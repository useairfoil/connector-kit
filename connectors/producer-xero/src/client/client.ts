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
  Stream,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { type XeroConnectionConfig, manifest } from "../manifest";
import * as XeroAuth from "./auth";

const baseUrl = "https://api.xero.com";
const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
// A page of 1,000 invoices with line items can take a while.
const attemptTimeout = Duration.minutes(2);
// Xero allows 60 calls a minute and 5 at once per org. A bit under, so other
// apps on the org still get through.
const callsPerMinute = 55;
const callsAtOnce = 5;

export type Params = Readonly<Record<string, string | number | boolean>>;

export type Request = {
  readonly params?: Params;
  /** Sent as `If-Modified-Since`. Only rows changed after it come back. */
  readonly modifiedSince?: Date;
};

export type XeroClientService = {
  /** Reads one response body, such as `/api.xro/2.0/Invoices`. */
  readonly get: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    request?: Request,
  ) => Effect.Effect<A, ConnectorError>;
};

export class XeroClient extends Context.Service<XeroClient, XeroClientService>()(
  "@useairfoil/producer-xero/XeroClient",
) {}

const ErrorBodySchema = Schema.Struct({
  Title: Schema.optional(Schema.String),
  Detail: Schema.optional(Schema.String),
  Message: Schema.optional(Schema.String),
});

// A missing scope, plan or region stops only the table that asked.
const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.Detail ?? body.Message ?? body.Title),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((detail) => {
      const reason =
        response.status === 401 &&
        (response.headers["www-authenticate"] ?? "").includes("insufficient_scope")
          ? "the app doesn't have the scope for it"
          : response.status === 403
            ? "the org's plan, region or the app's role doesn't allow it"
            : detail;
      return Effect.fail(
        new ConnectorError({
          message: `Xero API returned ${response.status} for ${path}${reason ? `: ${reason}` : ""}`,
        }),
      );
    }),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

// Xero reads `If-Modified-Since` as UTC `yyyy-mm-ddThh:mm:ss`.
const modifiedSinceHeader = (date: Date) => date.toISOString().slice(0, 19);

export const make = Effect.fnUntraced(function* (auth: XeroAuth.XeroAuthService) {
  const limiter = yield* RateLimiter.RateLimiter;
  const calls = yield* Semaphore.make(callsAtOnce);
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(baseUrl)),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    // Waits on `429` for `Retry-After`, with no cap: the daily limit can mean
    // hours. That is a wait, not a failure.
    HttpClient.withRateLimiter({
      limiter,
      key: "xero",
      limit: callsPerMinute,
      window: "1 minute",
      algorithm: "token-bucket",
    }),
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const get = <A>(schema: Schema.Decoder<A>, path: string, request: Request = {}) =>
    auth.get.pipe(
      Effect.flatMap((token) =>
        client
          .execute(
            HttpClientRequest.get(path).pipe(
              HttpClientRequest.bearerToken(Redacted.value(token)),
              HttpClientRequest.setUrlParams(request.params ?? {}),
              HttpClientRequest.setHeaders(
                request.modifiedSince === undefined
                  ? {}
                  : { "If-Modified-Since": modifiedSinceHeader(request.modifiedSince) },
              ),
            ),
          )
          .pipe(
            calls.withPermits(1),
            Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
            Effect.mapError(
              (error) =>
                new ConnectorError({
                  message: `Xero API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
                  cause: error,
                }),
            ),
          ),
      ),
      Effect.flatMap((response) =>
        HttpClientResponse.matchStatus(response, {
          "2xx": (ok) =>
            HttpClientResponse.schemaBodyJson(schema)(ok).pipe(
              Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
              Effect.mapError(
                (error) =>
                  new ConnectorError({
                    message: `Xero API response for ${path} does not match the schema`,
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

  return XeroClient.of({ get });
});

/** Reads the list Xero returns under `key`, such as `Invoices`. */
export const list = <A>(
  client: XeroClientService,
  key: string,
  item: Schema.Decoder<A>,
  path: string,
  request?: Request,
) =>
  client
    .get(Schema.Struct({ [key]: Schema.Array(item) }), path, request)
    .pipe(Effect.map((body) => body[key]));

/**
 * Reads numbered pages from 1 until one comes back short. Every paged Xero
 * API stops that way, whatever its paging fields are called.
 */
export const allPages = <A>(
  size: number,
  read: (page: number) => Effect.Effect<ReadonlyArray<A>, ConnectorError>,
) =>
  Stream.paginate(1, (page) =>
    read(page).pipe(
      Effect.map(
        (items) => [items, items.length < size ? Option.none() : Option.some(page + 1)] as const,
      ),
    ),
  ).pipe(Stream.runCollect);

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

/** The client with auth and the limiter left open, so tests can give their own. */
export const layerWithoutAuth: Layer.Layer<
  XeroClient,
  never,
  HttpClient.HttpClient | XeroAuth.XeroAuth | RateLimiter.RateLimiter
> = Layer.effect(XeroClient)(XeroAuth.XeroAuth.pipe(Effect.flatMap(make)));

export const layer = (
  config: XeroConnectionConfig,
): Layer.Layer<XeroClient, never, HttpClient.HttpClient> =>
  layerWithoutAuth.pipe(Layer.provide([XeroAuth.layer(config), RateLimiterLive]));

export const layerConfig = (
  config: Config.Wrap<XeroConnectionConfig>,
): Layer.Layer<XeroClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
