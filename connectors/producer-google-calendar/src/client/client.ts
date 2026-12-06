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
  Schedule,
  Schema,
  Semaphore,
  Stream,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { type GoogleCalendarConfig, manifest } from "../manifest";
import * as GoogleCalendarAuth from "./auth";

export const API_VERSION = "v3";

const baseUrl = `https://www.googleapis.com/calendar/${API_VERSION}`;
const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const requestTimeout = Duration.minutes(2);
// The limits are per minute. Keep waiting; a failed table stays stopped until
// restart.
const limitRetry = Schedule.min([
  Schedule.exponential("2 seconds").pipe(Schedule.jittered),
  Schedule.spaced("1 minute"),
]);
const maxConcurrent = 4;

// A 403 with these reasons is a rate limit, not a lack of access.
const limitReasons = new Set(["rateLimitExceeded", "userRateLimitExceeded", "quotaExceeded"]);

const ErrorBodySchema = Schema.Struct({
  error: Schema.optional(
    Schema.Struct({
      message: Schema.optional(Schema.String),
      errors: Schema.optional(
        Schema.Array(Schema.Struct({ reason: Schema.optional(Schema.String) })),
      ),
    }),
  ),
});

/** Google answers 410 when a sync token is too old. */
export class SyncTokenExpired extends Data.TaggedError("SyncTokenExpired")<{}> {}

class RateLimited extends Data.TaggedError("RateLimited")<{ readonly message: string }> {}

/** Query parameters. Undefined ones are left out. */
export type Params = Readonly<Record<string, string | number | boolean | undefined>>;

export type Page<A> = {
  readonly items: ReadonlyArray<A>;
  readonly nextPageToken?: string | undefined;
  readonly nextSyncToken?: string | undefined;
};

export type SyncResult<A> = {
  readonly items: ReadonlyArray<A>;
  readonly nextSyncToken?: string | undefined;
};

export type GoogleCalendarClientService = {
  readonly page: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params: Params,
  ) => Effect.Effect<Page<A>, ConnectorError | SyncTokenExpired>;
  /**
   * Every page of a list, and the next sync token. If `syncToken` expired, it
   * reads everything again.
   */
  readonly sync: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params: Params,
  ) => Effect.Effect<SyncResult<A>, ConnectorError>;
  /** One response that is not a sync read, so a 410 is a plain error. */
  readonly get: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params?: Params,
  ) => Effect.Effect<A, ConnectorError>;
};

export class GoogleCalendarClient extends Context.Service<
  GoogleCalendarClient,
  GoogleCalendarClientService
>()("@useairfoil/producer-google-calendar/GoogleCalendarClient") {}

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.error),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap(
      (error): Effect.Effect<never, ConnectorError | SyncTokenExpired | RateLimited> => {
        const message = `Google Calendar API returned ${response.status} for ${path}${error?.message ? `: ${error.message}` : ""}`;
        if (response.status === 410) return Effect.fail(new SyncTokenExpired());
        const limited =
          response.status === 429 ||
          (response.status === 403 &&
            (error?.errors ?? []).some((item) => limitReasons.has(item.reason ?? "")));
        return limited
          ? Effect.fail(new RateLimited({ message }))
          : Effect.fail(new ConnectorError({ message }));
      },
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* () {
  const auth = yield* GoogleCalendarAuth.GoogleCalendarAuth;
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

  const send = <A>(schema: Schema.Decoder<A>, path: string, params: Params) =>
    Effect.gen(function* () {
      const response = yield* client.get(`${baseUrl}${path}`, { urlParams: params }).pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
        Effect.mapError(
          (cause) =>
            new ConnectorError({
              message: `Google Calendar API request failed for ${path}`,
              cause,
            }),
        ),
      );
      return yield* HttpClientResponse.matchStatus(response, {
        "2xx": (ok) =>
          HttpClientResponse.schemaBodyJson(schema)(ok).pipe(
            Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
            Effect.mapError(
              (cause) =>
                new ConnectorError({
                  message: `Google Calendar API response for ${path} does not match the schema`,
                  cause,
                }),
            ),
          ),
        orElse: (failed) => statusError(failed, path),
      });
    }).pipe(
      Effect.timeoutOrElse({
        duration: requestTimeout,
        orElse: () =>
          Effect.fail(
            new ConnectorError({ message: `Google Calendar API request timed out for ${path}` }),
          ),
      }),
      semaphore.withPermits(1),
      Effect.tapErrorTag("RateLimited", (error) =>
        Effect.logWarning(`${error.message}. Waiting to try again.`),
      ),
      Effect.retry({
        schedule: limitRetry,
        while: (error) => error._tag === "RateLimited",
      }),
      Effect.catchTag("RateLimited", (error) =>
        Effect.fail(new ConnectorError({ message: error.message })),
      ),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );

  const page = <A>(schema: Schema.Decoder<A>, path: string, params: Params) =>
    send(
      Schema.Struct({
        // Google leaves `items` out of an empty page.
        items: Schema.Array(schema).pipe(Schema.withDecodingDefaultKey(Effect.succeed([]))),
        nextPageToken: Schema.optional(Schema.String),
        nextSyncToken: Schema.optional(Schema.String),
      }),
      path,
      params,
    );

  const expiredError = (path: string) =>
    new ConnectorError({ message: `Google Calendar API returned 410 for ${path}` });

  const sync = <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params: Params,
  ): Effect.Effect<SyncResult<A>, ConnectorError> =>
    Stream.paginate(Option.none<string>(), (pageToken) =>
      page(schema, path, { ...params, pageToken: Option.getOrUndefined(pageToken) }).pipe(
        Effect.map(
          (body) =>
            [[body], Option.map(Option.fromUndefinedOr(body.nextPageToken), Option.some)] as const,
        ),
      ),
    ).pipe(
      Stream.runCollect,
      Effect.map((pages) => ({
        items: pages.flatMap((body) => body.items),
        nextSyncToken: pages.at(-1)?.nextSyncToken,
      })),
      Effect.catchTag("SyncTokenExpired", () =>
        params.syncToken === undefined
          ? Effect.fail(expiredError(path))
          : Effect.logWarning("Google Calendar sync token expired. Reading everything again.").pipe(
              Effect.annotateLogs({ path }),
              Effect.andThen(sync(schema, path, { ...params, syncToken: undefined })),
            ),
      ),
    );

  const get = <A>(schema: Schema.Decoder<A>, path: string, params: Params = {}) =>
    send(schema, path, params).pipe(
      Effect.catchTag("SyncTokenExpired", () => Effect.fail(expiredError(path))),
    );

  return GoogleCalendarClient.of({ page, sync, get });
});

export const layer = (
  config: GoogleCalendarConfig,
): Layer.Layer<GoogleCalendarClient, never, HttpClient.HttpClient> =>
  Layer.effect(GoogleCalendarClient)(make()).pipe(Layer.provide(GoogleCalendarAuth.layer(config)));

export const layerConfig = (
  config: Config.Wrap<GoogleCalendarConfig>,
): Layer.Layer<GoogleCalendarClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
