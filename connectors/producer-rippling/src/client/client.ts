import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer, Option, Redacted, Schema, Stream } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { manifest, type RipplingConfig } from "../manifest";

const baseUrl = "https://rest.ripplingapis.com";

/**
 * The newest version every company can call. Rippling's own SDK sends it too.
 * `2025-08-01` is newer, but still in controlled rollout.
 */
export const apiVersion = "2024-08-01";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// Rippling allows 600 calls per 10 seconds per token and path. One limit for
// all paths keeps us far below that.
const requestsPerSecond = 40;
const pageSize = 100;

export type Params = Readonly<Record<string, string>>;

export type Page<A> = {
  readonly items: ReadonlyArray<A>;
  /** `next_link`, if there are more pages. */
  readonly next: Option.Option<string>;
};

export type RipplingClientService = {
  /** Reads one page. `from` is the last page's `next_link`. */
  readonly page: <A>(
    item: Schema.Decoder<A>,
    path: string,
    params: Params,
    from: Option.Option<string>,
  ) => Effect.Effect<Page<A>, ConnectorError>;
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class RipplingClient extends Context.Service<RipplingClient, RipplingClientService>()(
  "@useairfoil/producer-rippling/RipplingClient",
) {}

const ErrorBodySchema = Schema.Struct({
  detail: Schema.optional(Schema.NullOr(Schema.String)),
  message: Schema.optional(Schema.NullOr(Schema.String)),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.detail ?? body.message),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Rippling API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

/**
 * The first page is the path with our params. Later pages are `next_link`.
 * It can leave out our params, so they are added back where it has none, as
 * Rippling's SDK does.
 */
const pageUrl = (path: string, params: Params, from: Option.Option<string>) => {
  const url = new URL(
    Option.getOrElse(from, () => path),
    baseUrl,
  );
  for (const [key, value] of Object.entries({ limit: String(pageSize), ...params })) {
    if (!url.searchParams.has(key)) url.searchParams.set(key, value);
  }
  return url;
};

const PageBody = Schema.Struct({
  results: Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
  next_link: Schema.optional(Schema.NullOr(Schema.String)),
});

/** `updated_at` can be null. Then the record was never changed, so it is `created_at`. */
const withUpdatedAt = (record: Readonly<Record<string, unknown>>) =>
  record.updated_at === null || record.updated_at === undefined
    ? { ...record, updated_at: record.created_at }
    : record;

export const make = Effect.fnUntraced(function* (config: RipplingConfig) {
  const limiter = yield* RateLimiter.RateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(Redacted.value(config.apiToken))),
    HttpClient.mapRequest(HttpClientRequest.setHeader("rippling-api-version", apiVersion)),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "rippling",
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

  const page = <A>(
    item: Schema.Decoder<A>,
    path: string,
    params: Params,
    from: Option.Option<string>,
  ): Effect.Effect<Page<A>, ConnectorError> => {
    const url = pageUrl(path, params, from);
    return client.execute(HttpClientRequest.get(url)).pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(
        (error) =>
          new ConnectorError({
            message: `Rippling API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
            cause: error,
          }),
      ),
      Effect.flatMap((response) =>
        HttpClientResponse.matchStatus(response, {
          "2xx": (ok) =>
            HttpClientResponse.schemaBodyJson(PageBody)(ok).pipe(
              Effect.flatMap((body) =>
                Schema.decodeUnknownEffect(Schema.Array(item))(
                  body.results.map(withUpdatedAt),
                ).pipe(Effect.map((results) => ({ results, next_link: body.next_link }))),
              ),
              Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
              Effect.mapError(
                (error) =>
                  new ConnectorError({
                    message: `Rippling API response for ${path} does not match the schema`,
                    cause: error,
                  }),
              ),
            ),
          orElse: (failed) => statusError(failed, path),
        }),
      ),
      Effect.map((body) => ({
        items: body.results,
        next: Option.fromNullishOr(body.next_link || undefined),
      })),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );
  };

  const list = <A>(item: Schema.Decoder<A>, path: string, params: Params = {}) =>
    Stream.runCollect(
      Stream.paginate(Option.none<string>(), (from) =>
        page(item, path, params, from).pipe(
          Effect.map(({ items, next }) => [items, Option.map(next, Option.some)] as const),
        ),
      ),
    );

  return RipplingClient.of({ page, list });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: RipplingConfig,
): Layer.Layer<RipplingClient, never, HttpClient.HttpClient> =>
  Layer.effect(RipplingClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<RipplingConfig>,
): Layer.Layer<RipplingClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
