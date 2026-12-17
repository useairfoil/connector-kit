import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import {
  Config,
  Context,
  Data,
  Duration,
  Effect,
  Layer,
  Option,
  Schedule,
  Schema,
  Stream,
} from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { type LinkedInAdsConfig, manifest } from "../manifest";
import { LinkedInAdsAuth } from "./auth";
import * as Auth from "./auth";

/** `Linkedin-Version`. Each version lives at least a year. */
export const API_VERSION = "202611";

const baseUrl = "https://api.linkedin.com/rest";
const maxRetries = 5;
const requestTimeout = Duration.minutes(2);
// Limits are per day and reset at midnight UTC. Keep waiting; a failed source
// stays stopped until restart.
const limitRetry = Schedule.min([Schedule.exponential("1 minute"), Schedule.spaced("10 minutes")]);
const retrySchedule = Metrics.retrySchedule({
  connector: manifest.name,
  baseDelay: Duration.seconds(1),
  times: maxRetries,
});

/**
 * Rest.li wants its `(`, `)`, `,` and `:` raw, and the values inside
 * percent-encoded. So queries are built here, not with `UrlParams`, which
 * encodes everything.
 */
export type Query = ReadonlyArray<readonly [string, string]>;

/** A Rest.li list, such as `List(a,b)`. */
export const restliList = (values: ReadonlyArray<string>) => `List(${values.join(",")})`;

/** A search finder's status filter. Lists hide some statuses unless asked. */
export const statusSearch = (statuses: ReadonlyArray<string>) =>
  `(status:(values:${restliList(statuses)}))`;

export const accountUrn = (account: string) =>
  encodeURIComponent(`urn:li:sponsoredAccount:${account}`);

/** The error LinkedIn sends, kept as the cause of a `ConnectorError`. */
export class ApiFailure extends Data.Class<{
  readonly status: number;
  readonly code: string | undefined;
}> {}

const ErrorBodySchema = Schema.Struct({
  message: Schema.optional(Schema.String),
  code: Schema.optional(Schema.String),
});

class RateLimited extends Data.TaggedError("RateLimited")<{ readonly message: string }> {}

class Unauthorized extends Data.TaggedError("Unauthorized")<{ readonly message: string }> {}

const statusError = (response: HttpClientResponse.HttpClientResponse, name: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.orElseSucceed(() => ({ message: undefined, code: undefined })),
    Effect.flatMap((body): Effect.Effect<never, ConnectorError | RateLimited | Unauthorized> => {
      const message = `LinkedIn API returned ${response.status}${body.code ? ` (${body.code})` : ""} for ${name}${body.message ? `: ${body.message}` : ""}`;
      if (response.status === 429) return Effect.fail(new RateLimited({ message }));
      if (response.status === 401) return Effect.fail(new Unauthorized({ message }));
      return Effect.fail(
        new ConnectorError({
          message,
          cause: new ApiFailure({ status: response.status, code: body.code }),
        }),
      );
    }),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

/** A finder page. */
const PagingSchema = Schema.Struct({
  metadata: Schema.optional(Schema.Struct({ nextPageToken: Schema.optional(Schema.String) })),
  paging: Schema.optional(Schema.Struct({ total: Schema.optional(Schema.Number) })),
});

const PageSchema = <S extends Schema.Top>(item: S) =>
  Schema.Struct({ elements: Schema.Array(item), ...PagingSchema.fields });

export type ListOptions = {
  /** Search finders page with a token, the others with `start`. */
  readonly paging: "token" | "offset";
  readonly pageSize: number;
  readonly headers?: Readonly<Record<string, string>>;
  /** Only the first page, for checks. */
  readonly onePage?: boolean;
};

export type LinkedInAdsClientService = {
  /** `name` labels the span and errors, such as the resource name. */
  readonly get: <A>(
    name: string,
    schema: Schema.Decoder<A>,
    path: string,
    query?: Query,
    headers?: Readonly<Record<string, string>>,
  ) => Effect.Effect<A, ConnectorError>;
  /** Every element of a finder, page by page. */
  readonly list: <A>(
    name: string,
    item: Schema.Decoder<A>,
    path: string,
    query: Query,
    options: ListOptions,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class LinkedInAdsClient extends Context.Service<
  LinkedInAdsClient,
  LinkedInAdsClientService
>()("@useairfoil/producer-linkedin-ads/LinkedInAdsClient") {}

const toQueryString = (query: Query) =>
  query.length === 0 ? "" : `?${query.map(([key, value]) => `${key}=${value}`).join("&")}`;

export const make = Effect.gen(function* () {
  const auth = yield* LinkedInAdsAuth;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(
      HttpClientRequest.setHeaders({
        "Linkedin-Version": API_VERSION,
        "X-Restli-Protocol-Version": "2.0.0",
      }),
    ),
    HttpClient.retryTransient({ schedule: retrySchedule }),
  );

  const get = <A>(
    name: string,
    schema: Schema.Decoder<A>,
    path: string,
    query: Query = [],
    headers: Readonly<Record<string, string>> = {},
  ) =>
    Effect.gen(function* () {
      const token = yield* auth.get;
      const response = yield* client
        .execute(
          HttpClientRequest.get(`${baseUrl}${path}${toQueryString(query)}`).pipe(
            HttpClientRequest.bearerToken(token),
            HttpClientRequest.setHeaders(headers),
          ),
        )
        .pipe(
          Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
          Effect.mapError(
            (error) =>
              new ConnectorError({
                message: `LinkedIn API request failed for ${name}`,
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
                  message: `LinkedIn API response for ${name} does not match the schema`,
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
            new ConnectorError({ message: `LinkedIn API request timed out for ${name}` }),
          ),
      }),
      // A token can be revoked before it expires. Get a new one, once.
      Effect.tapErrorTag("Unauthorized", () => auth.invalidate),
      Effect.retry({ times: 1, while: (error) => error._tag === "Unauthorized" }),
      Effect.tapErrorTag("RateLimited", (error) =>
        Effect.logWarning(`${error.message}. Waiting to try again.`),
      ),
      Effect.retry({ schedule: limitRetry, while: (error) => error._tag === "RateLimited" }),
      Effect.catchTag(["RateLimited", "Unauthorized"], (error) =>
        Effect.fail(new ConnectorError({ message: error.message })),
      ),
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: `${path}:${name}` },
      }),
    );

  const list = <A>(
    name: string,
    item: Schema.Decoder<A>,
    path: string,
    query: Query,
    options: ListOptions,
  ) =>
    Stream.paginate(Option.none<string>(), (at) => {
      const page: Query =
        options.paging === "token"
          ? [
              ["pageSize", String(options.pageSize)],
              ...Option.match(at, {
                onNone: (): Query => [],
                onSome: (token): Query => [["pageToken", encodeURIComponent(token)]],
              }),
            ]
          : [
              ["start", Option.getOrElse(at, () => "0")],
              ["count", String(options.pageSize)],
            ];
      const next = ({
        elements,
        metadata,
        paging,
      }: typeof PagingSchema.Type & { readonly elements: ReadonlyArray<unknown> }) => {
        if (options.onePage) return Option.none<string>();
        if (options.paging === "token") return Option.fromNullishOr(metadata?.nextPageToken);
        // Without a total, a full page means there may be more.
        const end = Number(Option.getOrElse(at, () => "0")) + elements.length;
        const total = paging?.total ?? (elements.length >= options.pageSize ? Infinity : end);
        return elements.length > 0 && end < total
          ? Option.some(String(end))
          : Option.none<string>();
      };
      return get(name, PageSchema(item), path, [...query, ...page], options.headers).pipe(
        Effect.map(
          (response) => [response.elements, Option.map(next(response), Option.some)] as const,
        ),
      );
    }).pipe(Stream.runCollect);

  return LinkedInAdsClient.of({ get, list });
});

type ClientConfig = Pick<LinkedInAdsConfig, "clientId" | "clientSecret" | "refreshToken">;

/** The client, for tests that give it their own auth. */
export const layerWithoutAuth: Layer.Layer<
  LinkedInAdsClient,
  never,
  HttpClient.HttpClient | LinkedInAdsAuth
> = Layer.effect(LinkedInAdsClient)(make);

export const layer = (
  config: ClientConfig,
): Layer.Layer<LinkedInAdsClient, never, HttpClient.HttpClient> =>
  layerWithoutAuth.pipe(Layer.provide(Auth.layer(config)));

export const layerConfig = (
  config: Config.Wrap<LinkedInAdsConfig>,
): Layer.Layer<LinkedInAdsClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
