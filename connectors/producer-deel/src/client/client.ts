import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import {
  Config,
  Context,
  Data,
  Duration,
  Effect,
  Layer,
  Option,
  Redacted,
  Schema,
  Stream,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { type DeelConnectionConfig, manifest } from "../manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// Deel allows 5 a second for the whole organization, shared with the
// customer's other integrations. Keep one free.
const requestsPerSecond = 4;

/**
 * The newest stable `X-Version` of the endpoints we read. Without the header,
 * Deel serves the oldest version that isn't beta or sunset.
 */
export const defaultVersion = "2026-01-01";

export type Params = Readonly<Record<string, string | number | boolean>>;

export type Request = {
  readonly params?: Params;
  /** `X-Version`. Defaults to `defaultVersion`. */
  readonly version?: string;
};

/**
 * How a list pages.
 * - `offset` sends `limit` and `offset`, and ends at `total_rows` or a short page.
 * - `cursor` sends the size in `sizeParam` and the cursor in `param`. It reads the
 *   next cursor from `page.cursor`, `pagination.nextCursor`, `next_cursor`, `cursor`
 *   or `next`, and ends on `has_more`, `has_next_page` or `pagination.hasMore`
 *   false, no cursor, or an empty page.
 */
export type Paging =
  | { readonly kind: "offset"; readonly size: number }
  | {
      readonly kind: "cursor";
      /** Left out for lists without a page size. */
      readonly size?: number;
      readonly param?: "cursor" | "after_cursor" | "next";
      readonly sizeParam?: "limit" | "page_size";
    };

export type OneRequest = Request & {
  /** The object is the whole body, not in `data`. */
  readonly bare?: boolean;
};

export type ListRequest = Request & {
  readonly paging?: Paging;
  /** Where the rows are. Most lists use `data`. */
  readonly itemsIn?: "data" | "data.rows" | "entitlements";
};

export type Page<A> = {
  readonly items: ReadonlyArray<A>;
  /** The next offset or cursor, if there are more pages. */
  readonly next: Option.Option<string>;
};

export type DeelClientService = {
  /** Reads one `data` object, such as `/contracts/{id}`. A `404` gives none. */
  readonly oneIfFound: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request?: OneRequest,
  ) => Effect.Effect<Option.Option<A>, ConnectorError>;
  /** Reads every page of a list. Without `paging`, the list has no pages. */
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request?: ListRequest,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
  /** Like `list`, but a `404` gives no rows, such as a record removed since we listed it. */
  readonly listIfFound: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request?: ListRequest,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
  /** Reads one page of a list, for backfills. */
  readonly page: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly paging: Paging; readonly from: Option.Option<string> },
  ) => Effect.Effect<Page<A>, ConnectorError>;
};

export class DeelClient extends Context.Service<DeelClient, DeelClientService>()(
  "@useairfoil/producer-deel/DeelClient",
) {}

class NotFound extends Data.TaggedError("NotFound")<{ readonly path: string }> {}

const notFoundError = (error: NotFound) =>
  new ConnectorError({ message: `Deel API returned 404 for ${error.path}` });

const OptionalString = Schema.optional(Schema.NullOr(Schema.String));
const OptionalBoolean = Schema.optional(Schema.NullOr(Schema.Boolean));

/** Every place Deel puts the next page. Each list uses one of them. */
const PageInfoSchema = Schema.Struct({
  page: Schema.optional(
    Schema.NullOr(
      Schema.Struct({
        cursor: OptionalString,
        total_rows: Schema.optional(Schema.NullOr(Schema.Number)),
      }),
    ),
  ),
  pagination: Schema.optional(
    Schema.NullOr(Schema.Struct({ nextCursor: OptionalString, hasMore: OptionalBoolean })),
  ),
  total: Schema.optional(Schema.Number),
  next_cursor: OptionalString,
  cursor: OptionalString,
  next: OptionalString,
  has_more: OptionalBoolean,
  has_next_page: OptionalBoolean,
});

type PageInfo = typeof PageInfoSchema.Type;

const nextCursor = (info: PageInfo, count: number) => {
  if (
    count === 0 ||
    info.has_more === false ||
    info.has_next_page === false ||
    info.pagination?.hasMore === false
  ) {
    return Option.none<string>();
  }
  return Option.fromNullishOr(
    info.page?.cursor ||
      info.pagination?.nextCursor ||
      info.next_cursor ||
      info.cursor ||
      info.next ||
      undefined,
  );
};

const nextOffset = (info: PageInfo, offset: number, count: number, size: number) => {
  const total = info.page?.total_rows ?? info.total;
  const done = count === 0 || (total === undefined ? count < size : offset + count >= total);
  return done ? Option.none<string>() : Option.some(String(offset + count));
};

const ErrorBodySchema = Schema.Struct({
  errors: Schema.optional(Schema.Array(Schema.Struct({ message: OptionalString }))),
  message: OptionalString,
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.errors?.[0]?.message ?? body.message ?? undefined),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Deel API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (config: DeelConnectionConfig) {
  const limiter = yield* RateLimiter.RateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(config.apiBaseUrl)),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(Redacted.value(config.apiToken))),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "deel",
      limit: requestsPerSecond,
      window: "1 second",
      algorithm: "token-bucket",
      // `retryTransient` retries `429`, with a cap and a metric.
      times: 0,
      disableResponseInspection: true,
    }),
    // Also retries timeouts, and 429 and 503 after `Retry-After`.
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const get = <A>(schema: Schema.Decoder<A>, path: string, request: Request) =>
    client
      .execute(
        HttpClientRequest.get(path).pipe(
          HttpClientRequest.setUrlParams(request.params ?? {}),
          HttpClientRequest.setHeader("x-version", request.version ?? defaultVersion),
        ),
      )
      .pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
        Effect.mapError(
          (error) =>
            new ConnectorError({
              message: `Deel API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
              cause: error,
            }),
        ),
        Effect.flatMap((response) =>
          HttpClientResponse.matchStatus(response, {
            "2xx": (ok) =>
              HttpClientResponse.schemaBodyJson(schema)(ok).pipe(
                Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
                Effect.mapError(
                  (error) =>
                    new ConnectorError({
                      message: `Deel API response for ${path} does not match the schema`,
                      cause: error,
                    }),
                ),
              ),
            404: () => Effect.fail(new NotFound({ path })),
            orElse: (failed) => statusError(failed, path),
          }),
        ),
        Effect.withSpan(Telemetry.SpanName.apiFetch, {
          kind: "client",
          attributes: { [Telemetry.Attr.apiPath]: path },
        }),
      );

  /** Reads one response, and returns its rows and where the next page is. */
  const readList = <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: Request,
    itemsIn: ListRequest["itemsIn"],
  ): Effect.Effect<
    { readonly items: ReadonlyArray<A>; readonly info: PageInfo },
    ConnectorError | NotFound
  > => {
    const items = Schema.Array(item);
    switch (itemsIn) {
      case "data.rows":
        return get(
          Schema.Struct({
            data: Schema.Struct({
              rows: items,
              has_more: OptionalBoolean,
              next_cursor: OptionalString,
            }),
          }),
          path,
          request,
        ).pipe(Effect.map(({ data }) => ({ items: data.rows, info: data })));
      case "entitlements":
        return get(Schema.Struct({ entitlements: items }), path, request).pipe(
          Effect.map((body) => ({ items: body.entitlements, info: {} })),
        );
      default:
        return get(Schema.Struct({ ...PageInfoSchema.fields, data: items }), path, request).pipe(
          Effect.map((body) => ({ items: body.data, info: body })),
        );
    }
  };

  const readPage = <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly paging: Paging; readonly from: Option.Option<string> },
  ): Effect.Effect<Page<A>, ConnectorError | NotFound> => {
    const { paging, from, itemsIn, ...rest } = request;
    if (paging.kind === "offset") {
      const offset = Number(Option.getOrElse(from, () => "0"));
      return readList(
        item,
        path,
        { ...rest, params: { ...rest.params, limit: paging.size, offset } },
        itemsIn,
      ).pipe(
        Effect.map(({ items, info }) => ({
          items,
          next: nextOffset(info, offset, items.length, paging.size),
        })),
      );
    }
    const cursor = Option.match(from, {
      onNone: () => ({}),
      onSome: (value) => ({ [paging.param ?? "cursor"]: value }),
    });
    const size = paging.size === undefined ? {} : { [paging.sizeParam ?? "limit"]: paging.size };
    return readList(
      item,
      path,
      { ...rest, params: { ...rest.params, ...size, ...cursor } },
      itemsIn,
    ).pipe(
      Effect.map(({ items, info }) => ({
        items,
        // A list that ignores our cursor sends the same one back. Stop there,
        // rather than read the first page forever.
        next: Option.filter(nextCursor(info, items.length), (next) => !Option.contains(from, next)),
      })),
    );
  };

  const readAll = <A>(item: Schema.Decoder<A>, path: string, request: ListRequest = {}) => {
    const { paging, itemsIn, ...rest } = request;
    if (paging === undefined) {
      return readList(item, path, rest, itemsIn).pipe(Effect.map(({ items }) => items));
    }
    return Stream.runCollect(
      Stream.paginate(Option.none<string>(), (from) =>
        readPage(item, path, { ...rest, itemsIn, paging, from }).pipe(
          Effect.map(({ items, next }) => [items, Option.map(next, Option.some)] as const),
        ),
      ),
    );
  };

  const readOne = <A>(item: Schema.Decoder<A>, path: string, request: OneRequest) => {
    const { bare, ...rest } = request;
    return bare
      ? get(item, path, rest)
      : get(Schema.Struct({ data: item }), path, rest).pipe(Effect.map((body) => body.data));
  };

  return DeelClient.of({
    oneIfFound: (item, path, request = {}) =>
      readOne(item, path, request).pipe(
        Effect.map(Option.some),
        Effect.catchTag("NotFound", () => Effect.succeed(Option.none())),
      ),
    list: (item, path, request) =>
      readAll(item, path, request).pipe(
        Effect.catchTag("NotFound", (error) => Effect.fail(notFoundError(error))),
      ),
    listIfFound: (item, path, request) =>
      readAll(item, path, request).pipe(Effect.catchTag("NotFound", () => Effect.succeed([]))),
    page: (item, path, request) =>
      readPage(item, path, request).pipe(
        Effect.catchTag("NotFound", (error) => Effect.fail(notFoundError(error))),
      ),
  });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: DeelConnectionConfig,
): Layer.Layer<DeelClient, never, HttpClient.HttpClient> =>
  Layer.effect(DeelClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<DeelConnectionConfig>,
): Layer.Layer<DeelClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
