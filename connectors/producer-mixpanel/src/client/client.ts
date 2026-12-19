import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer, Redacted, Schema, Stream } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { type MixpanelConfig, manifest } from "../manifest";

/** The Platform API is the only one with a version. */
export const PLATFORM_API_VERSION = "2026-08-13";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const requestTimeout = Duration.minutes(2);
// A day of events can be a large body.
const exportTimeout = Duration.minutes(15);

/** Each API has its own host per data residency. */
export type Api = "export" | "query" | "app" | "platform" | "ingestion";

const hosts = {
  us: {
    export: "https://data.mixpanel.com/api/2.0",
    query: "https://mixpanel.com/api/query",
    app: "https://mixpanel.com/api/app",
    platform: "https://platform-us.mixpanel.com/v1",
    ingestion: "https://api.mixpanel.com",
  },
  eu: {
    export: "https://data-eu.mixpanel.com/api/2.0",
    query: "https://eu.mixpanel.com/api/query",
    app: "https://eu.mixpanel.com/api/app",
    platform: "https://platform-eu.mixpanel.com/v1",
    ingestion: "https://api-eu.mixpanel.com",
  },
  in: {
    export: "https://data-in.mixpanel.com/api/2.0",
    query: "https://in.mixpanel.com/api/query",
    app: "https://in.mixpanel.com/api/app",
    platform: "https://platform-in.mixpanel.com/v1",
    ingestion: "https://api-in.mixpanel.com",
  },
} as const satisfies Record<MixpanelConfig["region"], Record<Api, string>>;

export type Params = Readonly<Record<string, string | number | boolean | undefined>>;

export type Request = {
  readonly api: Exclude<Api, "export">;
  readonly path: string;
  readonly params?: Params;
  /** Sent as a form body with `POST`, as the Query API wants. */
  readonly form?: Params;
};

export type MixpanelClientService = {
  readonly projectId: number;
  readonly workspaceId: number;
  readonly json: <A>(
    schema: Schema.Decoder<A>,
    request: Request,
  ) => Effect.Effect<A, ConnectorError>;
  /** Reads `/export`, one JSON event per line. */
  readonly export: <A>(
    event: Schema.Decoder<A>,
    params: Params,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class MixpanelClient extends Context.Service<MixpanelClient, MixpanelClientService>()(
  "@useairfoil/producer-mixpanel/MixpanelClient",
) {}

// The Query and App APIs send `error`. The Platform API sends problem details.
const ErrorBodySchema = Schema.Struct({
  error: Schema.optional(Schema.String),
  detail: Schema.optional(Schema.NullOr(Schema.String)),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.error ?? body.detail ?? undefined),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Mixpanel API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

const requestError = (path: string) => (cause: unknown) =>
  new ConnectorError({ message: `Mixpanel API request failed for ${path}`, cause });

const decodeError = (path: string) => (cause: Schema.SchemaError) =>
  new ConnectorError({
    message: `Mixpanel API response for ${path} does not match the schema`,
    cause,
  });

export const make = Effect.fnUntraced(function* (config: MixpanelConfig) {
  const withRateLimiter = yield* RateLimiter.makeWithRateLimiter;
  const host = hosts[config.region];
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(
      HttpClientRequest.basicAuth(
        config.serviceAccountUsername,
        Redacted.value(config.serviceAccountSecret),
      ),
    ),
    // Retries 429 and 5xx, after `Retry-After` when sent.
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  // The Query, export and lookup table APIs take the project as a parameter.
  const projectParams = (api: Api): Params =>
    api === "query"
      ? { project_id: config.projectId, workspace_id: config.workspaceId }
      : api === "export" || api === "ingestion"
        ? { project_id: config.projectId }
        : {};

  const send = <A>(
    api: Api,
    path: string,
    request: HttpClientRequest.HttpClientRequest,
    timeout: Duration.Duration,
    read: (response: HttpClientResponse.HttpClientResponse) => Effect.Effect<A, ConnectorError>,
  ) => {
    // Hitting our own limit isn't an error: the call waits its turn. The
    // timeout covers only the call, not the wait.
    const rateLimit = (limit: number, window: Duration.Input) =>
      withRateLimiter({
        key: `mixpanel-${api}-${limit}`,
        limit,
        window,
        algorithm: "token-bucket",
        onExceeded: "delay",
      });
    const call = client.execute(request).pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(requestError(path)),
      Effect.flatMap((response) =>
        HttpClientResponse.matchStatus(response, {
          "2xx": read,
          orElse: (failed) => statusError(failed, path),
        }),
      ),
      Effect.timeoutOrElse({
        duration: timeout,
        orElse: () =>
          Effect.fail(
            new ConnectorError({ message: `Mixpanel API request timed out for ${path}` }),
          ),
      }),
    );
    // Per-project limits from Mixpanel's docs. The other APIs have none.
    const limited =
      api === "export"
        ? call.pipe(rateLimit(60, "1 hour"))
        : api === "query"
          ? call.pipe(rateLimit(60, "1 minute"), rateLimit(200, "1 hour"))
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
    const url = `${host[request.api]}${request.path}`;
    const params = { ...projectParams(request.api), ...request.params };
    const httpRequest =
      request.form === undefined
        ? HttpClientRequest.get(url).pipe(HttpClientRequest.setUrlParams(params))
        : HttpClientRequest.post(url).pipe(
            HttpClientRequest.setUrlParams(params),
            HttpClientRequest.bodyUrlParams(request.form),
          );
    return send(
      request.api,
      request.path,
      request.api === "platform"
        ? HttpClientRequest.setHeader(httpRequest, "Mixpanel-Version", PLATFORM_API_VERSION)
        : httpRequest,
      requestTimeout,
      (ok) =>
        HttpClientResponse.schemaBodyJson(schema)(ok).pipe(
          Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
          Effect.mapError((error) =>
            error._tag === "SchemaError"
              ? decodeError(request.path)(error)
              : requestError(request.path)(error),
          ),
        ),
    );
  };

  const exportEvents = <A>(event: Schema.Decoder<A>, params: Params) => {
    const decodeLine = Schema.decodeUnknownEffect(Schema.fromJsonString(event));
    return send(
      "export",
      "/export",
      HttpClientRequest.get(`${host.export}/export`).pipe(
        HttpClientRequest.setUrlParams({ ...projectParams("export"), ...params }),
      ),
      exportTimeout,
      (ok) =>
        Stream.fromEffect(ok.text).pipe(
          Stream.splitLines,
          Stream.filter((line) => line !== ""),
          Stream.mapError(requestError("/export")),
          Stream.mapEffect((line) =>
            decodeLine(line).pipe(Effect.mapError(decodeError("/export"))),
          ),
          Stream.runCollect,
        ),
    );
  };

  return MixpanelClient.of({
    projectId: config.projectId,
    workspaceId: config.workspaceId,
    json,
    export: exportEvents,
  });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: MixpanelConfig,
): Layer.Layer<MixpanelClient, never, HttpClient.HttpClient> =>
  Layer.effect(MixpanelClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<MixpanelConfig>,
): Layer.Layer<MixpanelClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
