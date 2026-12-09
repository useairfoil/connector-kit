import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer, Option, Redacted, Schema, Stream } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { type ChargebeeConfig, manifest } from "../manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// Test sites and the Starter plan allow 150 calls a minute, shared with the
// site's other apps. Keep some free.
const requestsPerSecond = 2;
/** The largest `limit` Chargebee allows. */
export const pageSize = 100;

export type Params = Readonly<Record<string, string | number | boolean>>;

export type ListRequest = {
  /** The key that holds each record in a list entry, such as `customer`. */
  readonly key: string;
  readonly params?: Params;
};

export type Page<A> = {
  readonly items: ReadonlyArray<A>;
  /** The next `offset`, if there are more pages. */
  readonly next: Option.Option<string>;
};

export type ChargebeeClientService = {
  /** Reads one page of a list. */
  readonly page: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly offset: Option.Option<string> },
  ) => Effect.Effect<Page<A>, ConnectorError>;
  /** Reads every page of a list. */
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class ChargebeeClient extends Context.Service<ChargebeeClient, ChargebeeClientService>()(
  "@useairfoil/producer-chargebee/ChargebeeClient",
) {}

export const RawRecord = Schema.Record(Schema.String, Schema.Unknown);

const ListBodySchema = Schema.Struct({
  list: Schema.Array(Schema.Record(Schema.String, RawRecord)),
  next_offset: Schema.optional(Schema.String),
});

const ErrorBodySchema = Schema.Struct({
  message: Schema.optional(Schema.String),
  api_error_code: Schema.optional(Schema.String),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => [body.api_error_code, body.message].filter(Boolean).join(": ")),
    Effect.orElseSucceed(() => ""),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Chargebee API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

/** Chargebee puts custom fields at the top level as `cf_<name>`. They go in `custom_fields`. */
export const withCustomFields = (record: typeof RawRecord.Type) => ({
  ...record,
  custom_fields: Object.fromEntries(
    Object.entries(record).filter(([name]) => name.startsWith("cf_")),
  ),
});

export const make = Effect.fnUntraced(function* (config: ChargebeeConfig) {
  const limiter = yield* RateLimiter.RateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(
      HttpClientRequest.prependUrl(`https://${config.site}.chargebee.com/api/v2`),
    ),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.basicAuth(Redacted.value(config.apiKey), "")),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "chargebee",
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
    request: ListRequest & { readonly offset: Option.Option<string> },
  ) =>
    client
      .get(path, {
        urlParams: {
          limit: pageSize,
          ...request.params,
          ...Option.match(request.offset, { onNone: () => ({}), onSome: (offset) => ({ offset }) }),
        },
      })
      .pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
        Effect.mapError(
          (error) =>
            new ConnectorError({
              message: `Chargebee API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
              cause: error,
            }),
        ),
        Effect.flatMap((response) =>
          HttpClientResponse.matchStatus(response, {
            "2xx": (ok) =>
              HttpClientResponse.schemaBodyJson(ListBodySchema)(ok).pipe(
                Effect.flatMap((body) =>
                  Effect.forEach(body.list, (entry) =>
                    Schema.decodeUnknownEffect(item)(withCustomFields(entry[request.key] ?? {})),
                  ).pipe(
                    Effect.map(
                      (items): Page<A> => ({
                        items,
                        next: Option.fromNullishOr(body.next_offset),
                      }),
                    ),
                  ),
                ),
                Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
                Effect.mapError(
                  (error) =>
                    new ConnectorError({
                      message: `Chargebee API response for ${path} does not match the schema`,
                      cause: error,
                    }),
                ),
              ),
            orElse: (failed) => statusError(failed, path),
          }),
        ),
        Effect.withSpan(Telemetry.SpanName.apiFetch, {
          kind: "client",
          attributes: { [Telemetry.Attr.apiPath]: path },
        }),
      );

  const list = <A>(item: Schema.Decoder<A>, path: string, request: ListRequest) =>
    Stream.paginate(Option.none<string>(), (offset) =>
      page(item, path, { ...request, offset }).pipe(
        Effect.map(({ items, next }) => [items, Option.map(next, Option.some)] as const),
      ),
    ).pipe(Stream.runCollect);

  return ChargebeeClient.of({ page, list });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: ChargebeeConfig,
): Layer.Layer<ChargebeeClient, never, HttpClient.HttpClient> =>
  Layer.effect(ChargebeeClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<ChargebeeConfig>,
): Layer.Layer<ChargebeeClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
