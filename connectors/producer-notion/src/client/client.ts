import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer, Option, Redacted, Schema, Stream } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { type NotionConnectionConfig, manifest } from "../manifest";

export const apiVersion = "2026-12-01";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// Notion allows an average of 3 calls a second per connection, or 10 on
// Business and Enterprise, and refuses bursts. Short windows keep calls spread.
const pace = {
  standard: { limit: 5, window: "2 seconds" },
  business: { limit: 9, window: "1 second" },
} as const;
const pageSize = 100;

type Params = Readonly<Record<string, string | number | ReadonlyArray<string>>>;

export type Request = {
  readonly path: string;
  readonly params?: Params;
  /** Sends a read-only `POST`, such as a search or a data source query. */
  readonly body?: Readonly<Record<string, unknown>>;
  /** Reads a `404` as an empty list, for a page or block that is gone or no longer shared. */
  readonly orEmpty?: boolean;
};

export type Page<A> = {
  readonly items: ReadonlyArray<A>;
  readonly next: Option.Option<string>;
  /** A data source query stopped at its 10,000-row limit. */
  readonly incomplete: boolean;
};

export type NotionClientService = {
  readonly get: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<A, ConnectorError>;
  /** Reads one object, or none if it is gone or no longer shared (`404`). */
  readonly find: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<Option.Option<A>, ConnectorError>;
  /** Reads one page of a list. Items sit under `key`, `results` by default. */
  readonly page: <A>(
    item: Schema.Decoder<A>,
    request: Request,
    cursor: Option.Option<string>,
    key?: string,
  ) => Effect.Effect<Page<A>, ConnectorError>;
  /** Every item of a list, page by page. */
  readonly stream: <A>(
    item: Schema.Decoder<A>,
    request: Request,
    key?: string,
  ) => Stream.Stream<A, ConnectorError>;
};

export class NotionClient extends Context.Service<NotionClient, NotionClientService>()(
  "@useairfoil/producer-notion/NotionClient",
) {}

const ErrorBodySchema = Schema.Struct({
  code: Schema.optional(Schema.String),
  message: Schema.optional(Schema.String),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map(({ code, message }) => [code, message].filter(Boolean).join(": ")),
    Effect.orElseSucceed(() => ""),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Notion API returned ${response.status} for ${path}${detail === "" ? "" : `: ${detail}`}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (config: NotionConnectionConfig) {
  const limiter = yield* RateLimiter.RateLimiter;
  const retry = Metrics.retrySchedule({
    connector: manifest.name,
    baseDelay: retryBaseDelay,
    times: maxRetries,
  });
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl("https://api.notion.com/v1")),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.setHeader("Notion-Version", apiVersion)),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(Redacted.value(config.accessToken))),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "notion",
      limit: pace[config.plan].limit,
      window: pace[config.plan].window,
      algorithm: "fixed-window",
      // `retryTransient` retries `429`, with a cap and a metric.
      times: 0,
      disableResponseInspection: true,
    }),
    HttpClient.retryTransient({ schedule: retry }),
    // Notion asks to retry `529` (overloaded) too, which `retryTransient` doesn't.
    HttpClient.transformResponse(
      Effect.repeat({ schedule: retry, while: (response) => response.status === 529 }),
    ),
  );

  const send = <A, E>(
    path: string,
    request: HttpClientRequest.HttpClientRequest,
    onResponse: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, E>,
  ) =>
    client.execute(request).pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(
        (error) =>
          new ConnectorError({ message: `Notion API request failed for ${path}`, cause: error }),
      ),
      Effect.flatMap(onResponse),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );

  const okOrFail =
    <A>(schema: Schema.Decoder<A>, path: string) =>
    (response: HttpClientResponse.HttpClientResponse) =>
      HttpClientResponse.matchStatus(response, {
        "2xx": (ok) =>
          HttpClientResponse.schemaBodyJson(schema)(ok).pipe(
            Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
            Effect.mapError(
              (error) =>
                new ConnectorError({
                  message: `Notion API response for ${path} does not match the schema`,
                  cause: error,
                }),
            ),
          ),
        orElse: (failed) => statusError(failed, path),
      });

  const toRequest = ({ path, params = {}, body }: Request) => {
    const request = body === undefined ? HttpClientRequest.get(path) : HttpClientRequest.post(path);
    return request.pipe(
      HttpClientRequest.setUrlParams(params),
      body === undefined ? (same) => same : HttpClientRequest.bodyJsonUnsafe(body),
    );
  };

  const get = <A>(schema: Schema.Decoder<A>, path: string, params: Params = {}) =>
    send(path, toRequest({ path, params }), okOrFail(schema, path));

  const find = <A>(schema: Schema.Decoder<A>, path: string, params: Params = {}) =>
    send(path, toRequest({ path, params }), (response) =>
      response.status === 404
        ? Effect.succeedNone
        : okOrFail(schema, path)(response).pipe(Effect.map(Option.some)),
    );

  const page = <A>(
    item: Schema.Decoder<A>,
    request: Request,
    cursor: Option.Option<string>,
    key = "results",
  ) => {
    const PageSchema = Schema.Struct({
      items: Schema.Array(item),
      next_cursor: Schema.optional(Schema.NullOr(Schema.String)),
      has_more: Schema.Boolean,
      request_status: Schema.optional(Schema.Struct({ type: Schema.String })),
    }).pipe(Schema.encodeKeys({ items: key }));
    const start = Option.match(cursor, {
      onNone: () => ({}),
      onSome: (start_cursor) => ({ start_cursor }),
    });
    // GET lists take the cursor in the query, searches and queries in the body.
    const paged: Request =
      request.body === undefined
        ? { ...request, params: { page_size: pageSize, ...request.params, ...start } }
        : { ...request, body: { page_size: pageSize, ...request.body, ...start } };
    return send(request.path, toRequest(paged), (response) =>
      request.orEmpty === true && response.status === 404
        ? Effect.succeed({ items: [], next: Option.none(), incomplete: false })
        : okOrFail(
            PageSchema,
            request.path,
          )(response).pipe(
            Effect.map((body) => ({
              items: body.items,
              next: body.has_more ? Option.fromNullishOr(body.next_cursor) : Option.none(),
              incomplete: body.request_status?.type === "incomplete",
            })),
          ),
    );
  };

  const stream = <A>(item: Schema.Decoder<A>, request: Request, key?: string) =>
    Stream.paginate(Option.none<string>(), (cursor) =>
      page(item, request, cursor, key).pipe(
        Effect.map(({ items, next }) => [items, Option.map(next, Option.some)] as const),
      ),
    );

  return NotionClient.of({ get, find, page, stream });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: NotionConnectionConfig,
): Layer.Layer<NotionClient, never, HttpClient.HttpClient> =>
  Layer.effect(NotionClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<NotionConnectionConfig>,
): Layer.Layer<NotionClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
