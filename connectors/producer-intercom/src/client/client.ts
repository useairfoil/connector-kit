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

import { type IntercomConnectionConfig, manifest } from "../manifest";

export const apiVersion = "2.18";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// Private apps share 10,000 calls a minute per workspace. Leave most of it to
// the customer's other apps.
const requestsPerMinute = 3000;
export const pageSize = 150;

const hosts = {
  us: "https://api.intercom.io",
  eu: "https://api.eu.intercom.io",
  au: "https://api.au.intercom.io",
};

export type Params = Readonly<Record<string, string | number | boolean>>;

export type Query =
  | { readonly field: string; readonly operator: string; readonly value: string | number }
  | { readonly operator: "AND" | "OR"; readonly value: ReadonlyArray<Query> };

export type SearchPage<A> = {
  readonly items: ReadonlyArray<A>;
  readonly next: Option.Option<string>;
};

export type IntercomClientService = {
  readonly get: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<A, ConnectorError>;
  /** Reads one object, or none if it is gone (`404`). */
  readonly find: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<Option.Option<A>, ConnectorError>;
  /** Reads every page of a list. Items sit under `key`. */
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    key: string,
    params?: Params,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
  /** Reads one page of a `POST .../search`, sorted by `sortBy` ascending. */
  readonly search: <A>(
    item: Schema.Decoder<A>,
    path: string,
    options: {
      readonly key: string;
      readonly query: Query;
      readonly sortBy: string;
      readonly startingAfter?: string;
    },
  ) => Effect.Effect<SearchPage<A>, ConnectorError>;
  /** Like `list`, but none if the parent is gone (`404`), such as a merged contact. */
  readonly listIfFound: <A>(
    item: Schema.Decoder<A>,
    path: string,
    key: string,
    params?: Params,
  ) => Effect.Effect<Option.Option<ReadonlyArray<A>>, ConnectorError>;
  /** Sends a read-only `POST`, such as `/calls/search`. */
  readonly post: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    body: unknown,
  ) => Effect.Effect<A, ConnectorError>;
};

export class IntercomClient extends Context.Service<IntercomClient, IntercomClientService>()(
  "@useairfoil/producer-intercom/IntercomClient",
) {}

const ErrorBodySchema = Schema.Struct({
  errors: Schema.optional(
    Schema.Array(
      Schema.Struct({
        code: Schema.optional(Schema.String),
        message: Schema.optional(Schema.String),
      }),
    ),
  ),
});

// Lists page by `starting_after`, by page number, or not at all. Page lists
// give `next` as a URL, as `{ page }`, or only `page` and `total_pages`, some
// inside `pages` and some at the top.
const PageNumbers = {
  page: Schema.optional(Schema.NullOr(Schema.Number)),
  total_pages: Schema.optional(Schema.NullOr(Schema.Number)),
};

const PagesSchema = Schema.Struct({
  ...PageNumbers,
  next: Schema.optional(
    Schema.NullOr(
      Schema.Union([
        Schema.String,
        Schema.Struct({
          page: Schema.optional(Schema.Number),
          starting_after: Schema.optional(Schema.NullOr(Schema.String)),
        }),
      ]),
    ),
  ),
});

const PagedSchema = Schema.Struct({
  ...PageNumbers,
  pages: Schema.optional(Schema.NullOr(PagesSchema)),
});

type Next =
  | { readonly page: number }
  | { readonly startingAfter: string }
  | { readonly query: Params };

const nextPage = (body: typeof PagedSchema.Type, page: number): Option.Option<Next> => {
  const next = body.pages?.next;
  // A URL carries its own query, such as `page=2` or the events' `before`.
  if (typeof next === "string") {
    return Option.some({ query: Object.fromEntries(new URL(next).searchParams) });
  }
  if (typeof next?.starting_after === "string") {
    return Option.some({ startingAfter: next.starting_after });
  }
  if (typeof next?.page === "number") return Option.some({ page: next.page });
  const total = body.pages?.total_pages ?? body.total_pages;
  return typeof total === "number" && page < total
    ? Option.some({ page: page + 1 })
    : Option.none();
};

class NotFound extends Data.TaggedError("NotFound") {}

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map(({ errors }) =>
      (errors ?? []).map((error) => [error.code, error.message].filter(Boolean).join(": ")),
    ),
    Effect.orElseSucceed(() => []),
    Effect.flatMap((details) =>
      Effect.fail(
        new ConnectorError({
          message: `Intercom API returned ${response.status} for ${path}${details.length > 0 ? `: ${details.join("; ")}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (config: IntercomConnectionConfig) {
  const limiter = yield* RateLimiter.RateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(hosts[config.region])),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.setHeader("Intercom-Version", apiVersion)),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(Redacted.value(config.accessToken))),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "intercom",
      limit: requestsPerMinute,
      window: "1 minute",
      algorithm: "token-bucket",
      // `retryTransient` retries `429`, with a cap and a metric.
      times: 0,
      disableResponseInspection: true,
    }),
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const send = <A, E, E2>(
    path: string,
    request: Effect.Effect<HttpClientResponse.HttpClientResponse, E>,
    onResponse: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, E2>,
  ) =>
    request.pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(
        (error) =>
          new ConnectorError({ message: `Intercom API request failed for ${path}`, cause: error }),
      ),
      Effect.flatMap(onResponse),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );

  const decode =
    <A>(schema: Schema.Decoder<A>, path: string) =>
    (response: HttpClientResponse.HttpClientResponse) =>
      HttpClientResponse.schemaBodyJson(schema)(response).pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
        Effect.mapError(
          (error) =>
            new ConnectorError({
              message: `Intercom API response for ${path} does not match the schema`,
              cause: error,
            }),
        ),
      );

  const okOrFail =
    <A>(schema: Schema.Decoder<A>, path: string) =>
    (response: HttpClientResponse.HttpClientResponse) =>
      HttpClientResponse.matchStatus(response, {
        "2xx": decode(schema, path),
        orElse: (failed) => statusError(failed, path),
      });

  const get = <A>(schema: Schema.Decoder<A>, path: string, params: Params = {}) =>
    send(path, client.get(path, { urlParams: params }), okOrFail(schema, path));

  const find = <A>(schema: Schema.Decoder<A>, path: string, params: Params = {}) =>
    send(path, client.get(path, { urlParams: params }), (response) =>
      response.status === 404
        ? Effect.succeed(Option.none<A>())
        : okOrFail(schema, path)(response).pipe(Effect.map(Option.some)),
    );

  const post = <A>(schema: Schema.Decoder<A>, path: string, body: unknown) =>
    send(
      path,
      client.execute(HttpClientRequest.post(path).pipe(HttpClientRequest.bodyJsonUnsafe(body))),
      okOrFail(schema, path),
    );

  const pages = <A, E>(
    item: Schema.Decoder<A>,
    path: string,
    key: string,
    params: Params,
    missing: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<never, E>,
  ) => {
    const PageSchema = Schema.Struct({ ...PagedSchema.fields, items: Schema.Array(item) }).pipe(
      Schema.encodeKeys({ items: key }),
    );
    const read = (next: Next) =>
      send(
        path,
        client.get(path, {
          urlParams: {
            per_page: pageSize,
            ...params,
            ...("page" in next ? { page: next.page } : {}),
            ...("startingAfter" in next ? { starting_after: next.startingAfter } : {}),
            ...("query" in next ? next.query : {}),
          },
        }),
        (response): Effect.Effect<typeof PageSchema.Type, ConnectorError | E> =>
          response.status === 404 ? missing(response) : okOrFail(PageSchema, path)(response),
      ).pipe(
        Effect.map((body) => {
          const page = "page" in next ? next.page : (body.pages?.page ?? body.page ?? 1);
          return [body.items, nextPage(body, page)] as const;
        }),
      );
    return Stream.paginate<Next, A, ConnectorError | E>({ query: {} }, read).pipe(
      Stream.runCollect,
    );
  };

  const list = <A>(item: Schema.Decoder<A>, path: string, key: string, params: Params = {}) =>
    pages(item, path, key, params, (response) => statusError(response, path));

  const listIfFound = <A>(
    item: Schema.Decoder<A>,
    path: string,
    key: string,
    params: Params = {},
  ) =>
    pages(item, path, key, params, () => Effect.fail(new NotFound())).pipe(
      Effect.map(Option.some),
      Effect.catchTag("NotFound", () => Effect.succeedNone),
    );

  const search = <A>(
    item: Schema.Decoder<A>,
    path: string,
    options: {
      readonly key: string;
      readonly query: Query;
      readonly sortBy: string;
      readonly startingAfter?: string;
    },
  ) =>
    post(
      Schema.Struct({ ...PagedSchema.fields, items: Schema.Array(item) }).pipe(
        Schema.encodeKeys({ items: options.key }),
      ),
      path,
      {
        query: options.query,
        sort: { field: options.sortBy, order: "ascending" },
        pagination: {
          per_page: pageSize,
          ...(options.startingAfter === undefined ? {} : { starting_after: options.startingAfter }),
        },
      },
    ).pipe(
      Effect.map((body) => ({
        items: body.items,
        next: Option.flatMap(nextPage(body, 0), (next) =>
          "startingAfter" in next ? Option.some(next.startingAfter) : Option.none(),
        ),
      })),
    );

  return IntercomClient.of({ get, find, list, listIfFound, search, post });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: IntercomConnectionConfig,
): Layer.Layer<IntercomClient, never, HttpClient.HttpClient> =>
  Layer.effect(IntercomClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<IntercomConnectionConfig>,
): Layer.Layer<IntercomClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
