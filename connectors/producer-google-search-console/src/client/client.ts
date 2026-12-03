import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import {
  Config,
  Context,
  Data,
  Duration,
  Effect,
  Layer,
  Redacted,
  Schedule,
  Schema,
  Semaphore,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { type SearchConsoleConfig, manifest } from "../manifest";
import {
  ErrorBodySchema,
  InspectResponseSchema,
  type QueryResponse,
  QueryResponseSchema,
  type SitemapEntry,
  SitemapsResponseSchema,
} from "../schemas/api";
import * as SearchConsoleAuth from "./auth";

export const API_VERSION = "v3";

const baseUrl = `https://www.googleapis.com/webmasters/${API_VERSION}`;
// URL Inspection is only on the newer host.
const inspectUrl = "https://searchconsole.googleapis.com/v1/urlInspection/index:inspect";
const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const requestTimeout = Duration.minutes(2);
// The load quota counts in 10 minute and 1 day chunks. Google says to wait 15
// minutes. Keep waiting; a failed source stays stopped until restart.
const limitRetry = Schedule.min([Schedule.exponential("1 minute"), Schedule.spaced("15 minutes")]);
// Page and query reports are costly for the load quota, so stay gentle.
const maxConcurrent = 2;

const quotaReasons = new Set(["quotaExceeded", "rateLimitExceeded", "userRateLimitExceeded"]);

export type SearchType =
  | "web"
  | "image"
  | "video"
  | "news"
  | "discover"
  | "googleNews"
  | "webMultimodal";

export type QueryRequest = {
  /** `YYYY-MM-DD`, a Pacific time day. */
  readonly day: string;
  readonly endDay?: string | undefined;
  readonly type: SearchType;
  readonly dimensions: ReadonlyArray<string>;
  readonly aggregationType?: "byPage" | undefined;
  readonly rowLimit: number;
  readonly startRow: number;
};

export type SearchConsoleClientService = {
  /** `name` labels the span and errors, such as the resource name. */
  readonly query: (
    name: string,
    request: QueryRequest,
  ) => Effect.Effect<QueryResponse, ConnectorError>;
  readonly listSitemaps: Effect.Effect<ReadonlyArray<SitemapEntry>, ConnectorError>;
  readonly inspect: (
    url: string,
  ) => Effect.Effect<{ readonly [key: string]: unknown }, ConnectorError>;
};

export class SearchConsoleClient extends Context.Service<
  SearchConsoleClient,
  SearchConsoleClientService
>()("@useairfoil/producer-google-search-console/SearchConsoleClient") {}

class QuotaExhausted extends Data.TaggedError("QuotaExhausted")<{ readonly message: string }> {}

const statusError = (response: HttpClientResponse.HttpClientResponse, name: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.error),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((error): Effect.Effect<never, ConnectorError | QuotaExhausted> => {
      const detail = error?.message ? `: ${error.message}` : "";
      const quota =
        response.status === 429 ||
        (response.status === 403 &&
          (error?.errors ?? []).some((item) => quotaReasons.has(item.reason ?? "")));
      return quota
        ? Effect.fail(
            new QuotaExhausted({ message: `Search Console quota used up for ${name}${detail}` }),
          )
        : Effect.fail(
            new ConnectorError({
              message: `Search Console API returned ${response.status}${error?.status ? ` ${error.status}` : ""} for ${name}${detail}`,
            }),
          );
    }),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (config: Pick<SearchConsoleConfig, "siteUrl">) {
  const auth = yield* SearchConsoleAuth.SearchConsoleAuth;
  const semaphore = yield* Semaphore.make(maxConcurrent);
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequestEffect((request) =>
      auth.get.pipe(
        Effect.map((token) => HttpClientRequest.bearerToken(request, Redacted.value(token))),
      ),
    ),
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );
  // `sc-domain:` and URL-prefix properties both go in the path encoded.
  const siteBase = `${baseUrl}/sites/${encodeURIComponent(config.siteUrl)}`;

  const send = <A>(
    name: string,
    path: string,
    request: HttpClientRequest.HttpClientRequest,
    schema: Schema.Decoder<A>,
  ) =>
    Effect.gen(function* () {
      const response = yield* client.execute(request).pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
        Effect.mapError(
          (error) =>
            new ConnectorError({
              message: `Search Console API request failed for ${name}`,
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
                  message: `Search Console API response for ${name} does not match the schema`,
                  cause: error,
                }),
            ),
          ),
        orElse: (failed) => statusError(failed, name),
      });
    }).pipe(
      Effect.timeoutOrElse({
        duration: requestTimeout,
        orElse: () =>
          Effect.fail(
            new ConnectorError({ message: `Search Console API request timed out for ${name}` }),
          ),
      }),
      // The timeout starts once a permit is free, so queue time doesn't count.
      semaphore.withPermits(1),
      Effect.tapErrorTag("QuotaExhausted", (error) =>
        Effect.logWarning(`${error.message}. Waiting to try again.`),
      ),
      Effect.retry({
        schedule: limitRetry,
        while: (error) => error._tag === "QuotaExhausted",
      }),
      Effect.catchTag("QuotaExhausted", (error) =>
        Effect.fail(new ConnectorError({ message: error.message })),
      ),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );

  const query = (name: string, request: QueryRequest) =>
    send(
      name,
      `searchAnalytics/query:${name}`,
      HttpClientRequest.post(`${siteBase}/searchAnalytics/query`).pipe(
        HttpClientRequest.bodyJsonUnsafe({
          startDate: request.day,
          endDate: request.endDay ?? request.day,
          type: request.type,
          dimensions: request.dimensions,
          ...(request.aggregationType ? { aggregationType: request.aggregationType } : {}),
          // Only finished days. Recent days come in with the lookback.
          dataState: "final",
          rowLimit: request.rowLimit,
          startRow: request.startRow,
        }),
      ),
      QueryResponseSchema,
    );

  const listSitemaps = send(
    "sitemaps",
    "sitemaps",
    HttpClientRequest.get(`${siteBase}/sitemaps`),
    SitemapsResponseSchema,
  ).pipe(Effect.map((response) => response.sitemap ?? []));

  const inspect = (url: string) =>
    send(
      "url_inspections",
      "urlInspection/index:inspect",
      HttpClientRequest.post(inspectUrl).pipe(
        HttpClientRequest.bodyJsonUnsafe({ inspectionUrl: url, siteUrl: config.siteUrl }),
      ),
      InspectResponseSchema,
    ).pipe(Effect.map((response) => response.inspectionResult));

  return SearchConsoleClient.of({ query, listSitemaps, inspect });
});

export const layer = (
  config: SearchConsoleConfig,
): Layer.Layer<SearchConsoleClient, never, HttpClient.HttpClient> =>
  Layer.effect(SearchConsoleClient)(make(config)).pipe(
    Layer.provide(SearchConsoleAuth.layer(config)),
  );

export const layerConfig = (
  config: Config.Wrap<SearchConsoleConfig>,
): Layer.Layer<SearchConsoleClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
