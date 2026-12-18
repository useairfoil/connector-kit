import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import {
  Config,
  Context,
  Duration,
  Effect,
  Layer,
  Option,
  Redacted,
  Schema,
  Semaphore,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";
import { gunzipSync, unzipSync } from "fflate";

import { type AmplitudeConfig, manifest } from "../manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const requestTimeout = Duration.minutes(2);
// One hour of events can be a large ZIP.
const exportTimeout = Duration.minutes(15);

export type Api = "analytics" | "data" | "experiment" | "agents";

const hosts = {
  us: {
    analytics: "https://amplitude.com",
    data: "https://data-api.amplitude.com",
    experiment: "https://experiment.amplitude.com",
    agents: "https://developer-api.amplitude.com",
  },
  eu: {
    analytics: "https://analytics.eu.amplitude.com",
    data: "https://data-api.eu.amplitude.com",
    experiment: "https://experiment.eu.amplitude.com",
    agents: "https://developer-api.eu.amplitude.com",
  },
} as const satisfies Record<AmplitudeConfig["region"], Record<Api, string>>;

export type Params = Readonly<Record<string, string | number | boolean | undefined>>;

export type Request = {
  readonly api: Api;
  readonly path: string;
  readonly params?: Params;
  /** Decoded instead of failing when the API answers `404`. */
  readonly notFound?: unknown;
};

export type AmplitudeClientService = {
  readonly projectId: number;
  readonly json: <A>(
    schema: Schema.Decoder<A>,
    request: Request,
  ) => Effect.Effect<A, ConnectorError>;
  readonly text: (request: Request) => Effect.Effect<string, ConnectorError>;
  /** Reads `/api/2/export` for one UTC hour (`YYYYMMDDTHH`). */
  readonly export: <A>(
    event: Schema.Decoder<A>,
    hour: string,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class AmplitudeClient extends Context.Service<AmplitudeClient, AmplitudeClientService>()(
  "@useairfoil/producer-amplitude/AmplitudeClient",
) {}

// The analytics APIs send `error` as text or as an object with `message`.
const ErrorBodySchema = Schema.Struct({
  error: Schema.optional(
    Schema.Union([Schema.String, Schema.Struct({ message: Schema.optional(Schema.String) })]),
  ),
  errors: Schema.optional(Schema.Array(Schema.Struct({ message: Schema.String }))),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map(
      (body) =>
        (typeof body.error === "string" ? body.error : body.error?.message) ??
        body.errors?.[0]?.message,
    ),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Amplitude API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

const requestError = (path: string) => (cause: unknown) =>
  new ConnectorError({ message: `Amplitude API request failed for ${path}`, cause });

const decodeError = (path: string) => (cause: Schema.SchemaError) =>
  new ConnectorError({
    message: `Amplitude API response for ${path} does not match the schema`,
    cause,
  });

export const make = Effect.fnUntraced(function* (config: AmplitudeConfig) {
  const withRateLimiter = yield* RateLimiter.makeWithRateLimiter;
  // Dashboard REST allows 5 requests at once and Taxonomy 4, per project.
  const analyticsSlots = yield* Semaphore.make(4);

  const host = hosts[config.region];
  const basic = HttpClientRequest.basicAuth(config.apiKey, Redacted.value(config.secretKey));

  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const authorize = (
    api: Api,
    request: HttpClientRequest.HttpClientRequest,
  ): Effect.Effect<HttpClientRequest.HttpClientRequest, ConnectorError> =>
    api !== "experiment"
      ? Effect.succeed(basic(request))
      : Option.match(config.experimentManagementKey, {
          onNone: () =>
            Effect.fail(
              new ConnectorError({
                message: "Set AMPLITUDE_EXPERIMENT_MANAGEMENT_KEY to read the Experiment tables",
              }),
            ),
          onSome: (key) =>
            Effect.succeed(HttpClientRequest.bearerToken(request, Redacted.value(key))),
        });

  const send = <A>(
    api: Api,
    path: string,
    request: HttpClientRequest.HttpClientRequest,
    timeout: Duration.Duration,
    read: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, ConnectorError>,
    notFound?: Effect.Effect<A, ConnectorError>,
  ) => {
    // Hitting our own limit isn't an error: the call waits its turn. The
    // timeout covers only the call, not the wait.
    const rateLimit = (limit: number, window: Duration.Input) =>
      withRateLimiter({
        key: `amplitude-${api}-${limit}`,
        limit,
        window,
        algorithm: "token-bucket",
        onExceeded: "delay",
      });

    const call = authorize(api, request).pipe(
      Effect.flatMap((authorized) =>
        client.execute(authorized).pipe(
          Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
          Effect.mapError(requestError(path)),
        ),
      ),
      Effect.flatMap((response) =>
        HttpClientResponse.matchStatus(response, {
          "2xx": read,
          404: (failed) => notFound ?? statusError(failed, path),
          orElse: (failed) => statusError(failed, path),
        }),
      ),
      Effect.timeoutOrElse({
        duration: timeout,
        orElse: () =>
          Effect.fail(
            new ConnectorError({ message: `Amplitude API request timed out for ${path}` }),
          ),
      }),
    );

    // Per-project limits from Amplitude's docs, a bit under them. Export
    // allows 360 an hour. Taxonomy allows 7,200 cost an hour and Dashboard
    // REST about 10,000 queries.
    const limited =
      path === "/api/2/export"
        ? call.pipe(rateLimit(300, "1 hour"))
        : api === "analytics"
          ? call.pipe(analyticsSlots.withPermit, rateLimit(60, "1 minute"))
          : call;

    return limited.pipe(
      Effect.mapError((error) =>
        error._tag === "RateLimiterError" ? requestError(path)(error) : error,
      ),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );
  };

  const json = <A>(schema: Schema.Decoder<A>, request: Request) => {
    const decode = (value: unknown) =>
      Schema.decodeUnknownEffect(schema)(value).pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
        Effect.mapError(decodeError(request.path)),
      );

    return send(
      request.api,
      request.path,
      HttpClientRequest.get(`${host[request.api]}${request.path}`).pipe(
        HttpClientRequest.setUrlParams(request.params ?? {}),
      ),
      requestTimeout,
      (ok) => ok.json.pipe(Effect.mapError(requestError(request.path)), Effect.flatMap(decode)),
      request.notFound === undefined ? undefined : decode(request.notFound),
    );
  };

  const text = (request: Request) =>
    send(
      request.api,
      request.path,
      HttpClientRequest.get(`${host[request.api]}${request.path}`).pipe(
        HttpClientRequest.setUrlParams(request.params ?? {}),
      ),
      requestTimeout,
      (ok) => ok.text.pipe(Effect.mapError(requestError(request.path))),
    );

  // A ZIP of gzipped files, one JSON event per line. `404` means no events.
  const exportEvents = <A>(event: Schema.Decoder<A>, hour: string) => {
    const path = "/api/2/export";
    const decodeLine = Schema.decodeUnknownEffect(Schema.fromJsonString(event));

    return send(
      "analytics",
      path,
      HttpClientRequest.get(`${host.analytics}${path}`).pipe(
        HttpClientRequest.setUrlParams({ start: hour, end: hour }),
      ),
      exportTimeout,
      (ok) =>
        ok.arrayBuffer.pipe(
          Effect.mapError(requestError(path)),
          Effect.flatMap((body) =>
            Effect.try({
              try: () =>
                Object.values(unzipSync(new Uint8Array(body))).flatMap((file) =>
                  new TextDecoder()
                    .decode(gunzipSync(file))
                    .split("\n")
                    .filter((line) => line !== ""),
                ),
              catch: requestError(path),
            }),
          ),
          Effect.flatMap((lines) =>
            Effect.forEach(lines, (line) =>
              decodeLine(line).pipe(Effect.mapError(decodeError(path))),
            ),
          ),
        ),
      Effect.succeed([]),
    );
  };

  return AmplitudeClient.of({ projectId: config.projectId, json, text, export: exportEvents });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: AmplitudeConfig,
): Layer.Layer<AmplitudeClient, never, HttpClient.HttpClient> =>
  Layer.effect(AmplitudeClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<AmplitudeConfig>,
): Layer.Layer<AmplitudeClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
