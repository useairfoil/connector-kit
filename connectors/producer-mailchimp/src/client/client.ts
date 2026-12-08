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

import { type MailchimpConfig, manifest } from "../manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
// Mailchimp stops a call after 120 seconds.
const attemptTimeout = Duration.minutes(2);
// Mailchimp allows 10 calls at once per user, shared with every other app.
const maxConcurrent = 5;
/** The largest `count` Mailchimp allows. */
export const pageSize = 1000;

export type Params = Readonly<Record<string, string | number>>;

export type ListRequest = {
  /** The response key that holds the items, such as `members`. */
  readonly items: string;
  readonly params?: Params;
};

export type MailchimpClientService = {
  /** Reads `pageSize` items from `offset`. */
  readonly page: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly offset: number },
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
  /** Reads every page of a list. */
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class MailchimpClient extends Context.Service<MailchimpClient, MailchimpClientService>()(
  "@useairfoil/producer-mailchimp/MailchimpClient",
) {}

const ErrorBodySchema = Schema.Struct({
  title: Schema.optional(Schema.String),
  detail: Schema.optional(Schema.String),
});

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => [body.title, body.detail].filter(Boolean).join(": ")),
    Effect.orElseSucceed(() => ""),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Mailchimp API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

export const make = Effect.fnUntraced(function* (config: Pick<MailchimpConfig, "apiKey">) {
  const apiKey = Redacted.value(config.apiKey);
  // Keys end with their data center, such as `-us6`, which picks the host.
  const dataCenter = /-([a-z]+\d+)$/.exec(apiKey)?.[1];
  if (dataCenter === undefined) {
    return yield* new ConnectorError({
      message: "MAILCHIMP_API_KEY must end with its data center, such as `-us6`",
    });
  }
  const semaphore = yield* Semaphore.make(maxConcurrent);
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(
      HttpClientRequest.prependUrl(`https://${dataCenter}.api.mailchimp.com/3.0`),
    ),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(apiKey)),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    // Retries timeouts, 429 and 5xx.
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const get = <A>(schema: Schema.Decoder<A>, path: string, params: Params) =>
    client.get(path, { urlParams: params }).pipe(
      semaphore.withPermits(1),
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(
        (error) =>
          new ConnectorError({
            message: `Mailchimp API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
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
                    message: `Mailchimp API response for ${path} does not match the schema`,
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

  const page = <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly offset: number },
  ) =>
    get(Schema.Struct({ [request.items]: Schema.Array(item) }), path, {
      count: pageSize,
      // `fields` and `exclude_fields` can't be sent together.
      ...(request.params?.fields === undefined && {
        exclude_fields: `_links,${request.items}._links`,
      }),
      ...request.params,
      offset: request.offset,
    }).pipe(Effect.map((body) => body[request.items] ?? []));

  const list = <A>(item: Schema.Decoder<A>, path: string, request: ListRequest) =>
    Stream.paginate(0, (offset) =>
      page(item, path, { ...request, offset }).pipe(
        Effect.map(
          (items) =>
            [
              items,
              items.length < pageSize ? Option.none() : Option.some(offset + pageSize),
            ] as const,
        ),
      ),
    ).pipe(Stream.runCollect);

  return MailchimpClient.of({
    page,
    list,
  });
});

export const layer = (
  config: Pick<MailchimpConfig, "apiKey">,
): Layer.Layer<MailchimpClient, ConnectorError, HttpClient.HttpClient> =>
  Layer.effect(MailchimpClient)(make(config));

export const layerConfig = (
  config: Config.Wrap<MailchimpConfig>,
): Layer.Layer<MailchimpClient, ConnectorError | Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
