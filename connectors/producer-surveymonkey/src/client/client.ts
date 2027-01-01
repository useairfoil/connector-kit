import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer, Option, Redacted, Schema, Stream } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { manifest, type SurveyMonkeyConfig } from "../manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// Private apps get 120 calls a minute.
const requestsPerMinute = 120;
// The largest `per_page` most lists allow. Bulk responses and webhooks allow 100.
const pageSize = 1000;

const hosts = {
  us: "https://api.surveymonkey.com/v3",
  eu: "https://api.eu.surveymonkey.com/v3",
  ca: "https://api.surveymonkey.ca/v3",
};

export type Params = Readonly<Record<string, string | number | boolean>>;

export type SurveyMonkeyClientService = {
  /** Reads one object. */
  readonly get: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<A, ConnectorError>;
  /** Reads every page of a list. */
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class SurveyMonkeyClient extends Context.Service<
  SurveyMonkeyClient,
  SurveyMonkeyClientService
>()("@useairfoil/producer-surveymonkey/SurveyMonkeyClient") {}

const ErrorBodySchema = Schema.Struct({
  error: Schema.optional(
    Schema.Struct({ id: Schema.optional(Schema.Unknown), message: Schema.optional(Schema.String) }),
  ),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map(({ error }) =>
      [error?.id === undefined ? undefined : String(error.id), error?.message]
        .filter(Boolean)
        .join(": "),
    ),
    Effect.orElseSucceed(() => ""),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `SurveyMonkey API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (config: SurveyMonkeyConfig) {
  const limiter = yield* RateLimiter.RateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(hosts[config.region])),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(Redacted.value(config.accessToken))),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "surveymonkey",
      limit: requestsPerMinute,
      window: "1 minute",
      algorithm: "token-bucket",
      // `retryTransient` retries `429`, with a cap and a metric.
      times: 0,
      disableResponseInspection: true,
    }),
    // Also retries timeouts and 5xx.
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const get = <A>(schema: Schema.Decoder<A>, path: string, params: Params = {}) =>
    client.get(path, { urlParams: params }).pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(
        (error) =>
          new ConnectorError({
            message: `SurveyMonkey API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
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
                    message: `SurveyMonkey API response for ${path} does not match the schema`,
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

  const list = <A>(item: Schema.Decoder<A>, path: string, params: Params = {}) => {
    const PageSchema = Schema.Struct({
      data: Schema.Array(item),
      links: Schema.Struct({ next: Schema.optional(Schema.String) }),
    });
    return Stream.paginate(1, (page) =>
      get(PageSchema, path, { per_page: pageSize, ...params, page }).pipe(
        Effect.map(
          (body) =>
            [
              body.data,
              body.links.next === undefined ? Option.none() : Option.some(page + 1),
            ] as const,
        ),
      ),
    ).pipe(Stream.runCollect);
  };

  return SurveyMonkeyClient.of({ get, list });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: SurveyMonkeyConfig,
): Layer.Layer<SurveyMonkeyClient, never, HttpClient.HttpClient> =>
  Layer.effect(SurveyMonkeyClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<SurveyMonkeyConfig>,
): Layer.Layer<SurveyMonkeyClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
