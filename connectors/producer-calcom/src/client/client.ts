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

import { type CalcomConfig, manifest } from "../manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// API keys get 120 requests a minute.
const requestsPerMinute = 120;

export type Params = Readonly<Record<string, string | number>>;

export type Request = {
  readonly params?: Params;
  /** The `cal-api-version` header. Endpoints without it fall back to an older shape. */
  readonly version?: string;
  /** A lower limit some endpoints have, on top of the key's 120 a minute. */
  readonly perMinute?: number;
};

/**
 * How a list pages. `offset` sends `take` and `skip` and ends on a short page.
 * `cursor` sends `limit` and `cursor` and ends when `hasMore` is false.
 */
export type Paging = {
  readonly kind: "offset" | "cursor";
  readonly size: number;
};

export type ListRequest = Request & {
  readonly paging?: Paging;
  /** History lists put the items in `data.auditLogs`, not in `data`. */
  readonly itemsIn?: "auditLogs";
};

export type CursorPage<A> = {
  readonly items: ReadonlyArray<A>;
  readonly nextCursor: Option.Option<string>;
};

export type CalcomClientService = {
  /** Reads one `data` object, such as `/v2/me`. */
  readonly one: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request?: Request,
  ) => Effect.Effect<A, ConnectorError>;
  /** Reads every page of a `data` list. Without `paging`, the list has no pages. */
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request?: ListRequest,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
  /** Like `list`, but a `403` gives `None`, such as a team the user doesn't admin. */
  readonly listIfAllowed: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request?: ListRequest,
  ) => Effect.Effect<Option.Option<ReadonlyArray<A>>, ConnectorError>;
  /** Reads one page of a cursor list. */
  readonly page: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: Request & { readonly cursor: Option.Option<string> },
  ) => Effect.Effect<CursorPage<A>, ConnectorError>;
};

export class CalcomClient extends Context.Service<CalcomClient, CalcomClientService>()(
  "@useairfoil/producer-calcom/CalcomClient",
) {}

class Forbidden extends Data.TaggedError("Forbidden")<{
  readonly path: string;
}> {}

const forbiddenError = (error: Forbidden) =>
  new ConnectorError({
    message: `Cal.com API returned 403 for ${error.path}: the key's user can't read it`,
  });

const PaginationSchema = Schema.Struct({
  nextCursor: Schema.NullOr(Schema.String),
  hasMore: Schema.Boolean,
});

const ErrorBodySchema = Schema.Struct({
  error: Schema.optional(Schema.Struct({ message: Schema.optional(Schema.String) })),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.error?.message),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Cal.com API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (
  config: Pick<CalcomConfig, "apiKey" | "apiBaseUrl">,
) {
  const limiter = yield* RateLimiter.RateLimiter;
  const withRateLimiter = yield* RateLimiter.makeWithRateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(config.apiBaseUrl)),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(Redacted.value(config.apiKey))),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "calcom",
      limit: requestsPerMinute,
      window: "1 minute",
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

  const get = <A>(schema: Schema.Decoder<A>, path: string, request: Request) => {
    const execute = client.execute(
      HttpClientRequest.get(path).pipe(
        HttpClientRequest.setUrlParams(request.params ?? {}),
        HttpClientRequest.setHeaders(
          request.version === undefined ? {} : { "cal-api-version": request.version },
        ),
      ),
    );
    return (
      request.perMinute === undefined
        ? execute
        : execute.pipe(
            withRateLimiter({
              key: `calcom-${request.perMinute}`,
              limit: request.perMinute,
              window: "1 minute",
              algorithm: "token-bucket",
              onExceeded: "delay",
            }),
          )
    ).pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(
        (error) =>
          new ConnectorError({
            message: `Cal.com API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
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
                    message: `Cal.com API response for ${path} does not match the schema`,
                    cause: error,
                  }),
              ),
            ),
          403: () => Effect.fail(new Forbidden({ path })),
          orElse: (failed) => statusError(failed, path),
        }),
      ),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );
  };

  const readPage = <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly cursor: Option.Option<string> },
  ) => {
    const withCursor = {
      ...request,
      params: {
        ...request.params,
        ...Option.match(request.cursor, {
          onNone: () => ({}),
          onSome: (cursor) => ({ cursor }),
        }),
      },
    };
    const body =
      request.itemsIn === "auditLogs"
        ? get(
            Schema.Struct({
              data: Schema.Struct({ auditLogs: Schema.Array(item) }),
              pagination: PaginationSchema,
            }),
            path,
            withCursor,
          ).pipe(
            Effect.map(({ data, pagination }) => ({
              data: data.auditLogs,
              pagination,
            })),
          )
        : get(
            Schema.Struct({ data: Schema.Array(item), pagination: PaginationSchema }),
            path,
            withCursor,
          );
    return body.pipe(
      Effect.map(({ data, pagination }) => ({
        items: data,
        nextCursor: pagination.hasMore
          ? Option.fromNullishOr(pagination.nextCursor)
          : Option.none<string>(),
      })),
    );
  };

  const readAll = <A>(item: Schema.Decoder<A>, path: string, request: ListRequest = {}) => {
    const { paging, ...rest } = request;
    const params = rest.params ?? {};
    const items = Schema.Struct({ data: Schema.Array(item) });
    if (paging === undefined) {
      return get(items, path, rest).pipe(Effect.map((body) => body.data));
    }
    const pages =
      paging.kind === "cursor"
        ? Stream.paginate(Option.none<string>(), (cursor) =>
            readPage(item, path, {
              ...rest,
              params: { ...params, limit: paging.size },
              cursor,
            }).pipe(
              Effect.map(
                ({ items, nextCursor }) => [items, Option.map(nextCursor, Option.some)] as const,
              ),
            ),
          )
        : Stream.paginate(0, (skip) =>
            get(items, path, {
              ...rest,
              params: { ...params, take: paging.size, skip },
            }).pipe(
              Effect.map(
                ({ data }) =>
                  [
                    data,
                    data.length < paging.size ? Option.none() : Option.some(skip + paging.size),
                  ] as const,
              ),
            ),
          );
    return Stream.runCollect(pages);
  };

  return CalcomClient.of({
    one: (item, path, request = {}) =>
      get(Schema.Struct({ data: item }), path, request).pipe(
        Effect.map((body) => body.data),
        Effect.catchTag("Forbidden", (error) => Effect.fail(forbiddenError(error))),
      ),
    list: (item, path, request) =>
      readAll(item, path, request).pipe(
        Effect.catchTag("Forbidden", (error) => Effect.fail(forbiddenError(error))),
      ),
    listIfAllowed: (item, path, request) =>
      readAll(item, path, request).pipe(
        Effect.map(Option.some),
        Effect.catchTag("Forbidden", () => Effect.succeedNone),
      ),
    page: (item, path, request) =>
      readPage(item, path, request).pipe(
        Effect.catchTag("Forbidden", (error) => Effect.fail(forbiddenError(error))),
      ),
  });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: Pick<CalcomConfig, "apiKey" | "apiBaseUrl">,
): Layer.Layer<CalcomClient, never, HttpClient.HttpClient> =>
  Layer.effect(CalcomClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<CalcomConfig>,
): Layer.Layer<CalcomClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
