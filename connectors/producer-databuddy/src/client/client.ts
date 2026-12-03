import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import {
  Config,
  Context,
  Duration,
  Effect,
  Exit,
  Layer,
  Redacted,
  Schema,
  Semaphore,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { type DatabuddyConfig, manifest } from "../manifest";
import {
  ErrorBodySchema,
  type SqlResponse,
  SqlResponseSchema,
  type WebsiteEntry,
  WebsitesResponseSchema,
} from "../schemas/api";

const baseUrl = "https://api.databuddy.cc";
const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
// Databuddy stops a query after 20 seconds, and a queued one waits up to 5.
const attemptTimeout = Duration.minutes(1);
const maxWebsites = 50;
const websitesTtl = Duration.minutes(10);
// SQL allows 60 queries a minute per key. The rate limit headers show the
// general API limit, so the limiter ignores them.
const queriesPerMinute = 60;

export type SqlRequest = {
  readonly sql: string;
  /** Values for `{name:Type}` placeholders. */
  readonly params: Readonly<Record<string, string | number>>;
  readonly limit: number;
};

export type DatabuddyClientService = {
  readonly listWebsites: Effect.Effect<ReadonlyArray<WebsiteEntry>, ConnectorError>;
  /** Runs one query over every website the key can read. `name` labels the span and errors. */
  readonly query: (name: string, request: SqlRequest) => Effect.Effect<SqlResponse, ConnectorError>;
};

export class DatabuddyClient extends Context.Service<DatabuddyClient, DatabuddyClientService>()(
  "@useairfoil/producer-databuddy/DatabuddyClient",
) {}

const statusError = (response: HttpClientResponse.HttpClientResponse, name: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((body) => {
      const detail = body?.message ?? body?.error;
      return Effect.fail(
        new ConnectorError({
          message: `Databuddy API returned ${response.status}${body?.code ? ` ${body.code}` : ""} for ${name}${detail ? `: ${detail}` : ""}`,
        }),
      );
    }),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (config: Pick<DatabuddyConfig, "apiKey">) {
  // Databuddy runs one query at a time per organization and rejects the rest.
  const semaphore = yield* Semaphore.make(1);
  const limiter = yield* RateLimiter.RateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(baseUrl)),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.setHeader("x-api-key", Redacted.value(config.apiKey))),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "databuddy",
      limit: queriesPerMinute,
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

  const send = <A>(
    name: string,
    request: HttpClientRequest.HttpClientRequest,
    schema: Schema.Decoder<A>,
  ) =>
    Effect.gen(function* () {
      const response = yield* client.execute(request).pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
        Effect.mapError(
          (error) =>
            new ConnectorError({
              message: `Databuddy API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${name}`,
              cause: error,
            }),
        ),
      );
      return yield* HttpClientResponse.matchStatus(response, {
        "2xx": (ok) =>
          HttpClientResponse.schemaBodyJson(schema)(ok).pipe(
            Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
            Effect.mapError(
              (error) =>
                new ConnectorError({
                  message: `Databuddy API response for ${name} does not match the schema`,
                  cause: error,
                }),
            ),
          ),
        orElse: (failed) => statusError(failed, name),
      });
    }).pipe(
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: request.url },
      }),
    );

  const listWebsites = send(
    "websites",
    HttpClientRequest.get("/v1/query/websites"),
    WebsitesResponseSchema,
  ).pipe(Effect.map((response) => response.websites));

  // Every query needs the website IDs, and the list rarely changes.
  const websiteIds = yield* listWebsites.pipe(
    Effect.flatMap((websites) =>
      websites.length > maxWebsites
        ? Effect.fail(
            new ConnectorError({
              message: `The Databuddy API key reads ${websites.length} websites, and one query takes at most ${maxWebsites}. Limit the key to fewer websites.`,
            }),
          )
        : Effect.succeed(websites.map((website) => website.id)),
    ),
    Effect.cachedWithTTL((exit) => (Exit.isSuccess(exit) ? websitesTtl : Duration.zero)),
  );

  const query = (name: string, request: SqlRequest) =>
    Effect.gen(function* () {
      const ids = yield* websiteIds;
      if (ids.length === 0) return { rows: [], truncated: false };
      return yield* send(
        name,
        HttpClientRequest.post("/sql/query").pipe(
          HttpClientRequest.bodyJsonUnsafe({ websiteIds: ids, ...request }),
        ),
        SqlResponseSchema,
      ).pipe(semaphore.withPermits(1));
    });

  return DatabuddyClient.of({ listWebsites, query });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: Pick<DatabuddyConfig, "apiKey">,
): Layer.Layer<DatabuddyClient, never, HttpClient.HttpClient> =>
  Layer.effect(DatabuddyClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<DatabuddyConfig>,
): Layer.Layer<DatabuddyClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
