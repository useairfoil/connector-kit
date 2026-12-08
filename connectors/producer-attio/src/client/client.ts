import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer, Option, Redacted, Schema, Stream } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";
import { RateLimiter } from "effect/persistence";

import { type AttioConfig, manifest } from "../manifest";

const baseUrl = "https://api.attio.com/v2";
const maxRetries = 5;
const retryBaseDelay = Duration.seconds(1);
const attemptTimeout = Duration.minutes(1);
// Attio allows 100 reads a second per workspace, shared with its other apps.
const requestsPerSecond = 25;

export type Params = Readonly<Record<string, string | number | boolean>>;

/**
 * How a list pages.
 * - `offset` sends `limit` and `offset` in the URL, and ends on a short page.
 * - `query` is a `POST .../query` with `limit` and `offset` in the body.
 * - `cursor` sends `limit` and `cursor`, and ends when `next_cursor` is null.
 */
export type Paging = {
  readonly kind: "offset" | "query" | "cursor";
  readonly size: number;
};

export type ListRequest = {
  readonly params?: Params;
  readonly paging?: Paging;
  /** A thread puts its comments in `data.comments`, not in `data`. */
  readonly itemsIn?: "data.comments";
  /** A lower limit some lists have, such as notes. */
  readonly perSecond?: number;
  /** Reads at most this many rows, for checks. */
  readonly max?: number;
};

export type AttioClientService = {
  readonly one: <A>(item: Schema.Decoder<A>, path: string) => Effect.Effect<A, ConnectorError>;
  readonly list: <A>(
    item: Schema.Decoder<A>,
    path: string,
    request?: ListRequest,
  ) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
};

export class AttioClient extends Context.Service<AttioClient, AttioClientService>()(
  "@useairfoil/producer-attio/AttioClient",
) {}

const ErrorBodySchema = Schema.Struct({ message: Schema.optional(Schema.String) });

const statusError = (response: HttpClientResponse.HttpClientResponse, path: string) =>
  HttpClientResponse.schemaBodyJson(ErrorBodySchema)(response).pipe(
    Effect.map((body) => body.message),
    Effect.orElseSucceed(() => undefined),
    Effect.flatMap((detail) =>
      Effect.fail(
        new ConnectorError({
          message: `Attio API returned ${response.status} for ${path}${detail ? `: ${detail}` : ""}`,
        }),
      ),
    ),
    Effect.tapError((error) => Telemetry.annotateError("api_status", error)),
  );

const CursorPageSchema = Schema.Struct({
  pagination: Schema.Struct({ next_cursor: Schema.NullOr(Schema.String) }),
});

export const make = Effect.fnUntraced(function* (config: AttioConfig) {
  const limiter = yield* RateLimiter.RateLimiter;
  const withRateLimiter = yield* RateLimiter.makeWithRateLimiter;
  const client = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(baseUrl)),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
    HttpClient.mapRequest(HttpClientRequest.bearerToken(Redacted.value(config.apiKey))),
    HttpClient.transform((effect) => Effect.timeout(effect, attemptTimeout)),
    HttpClient.withRateLimiter({
      limiter,
      key: "attio",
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

  const send = <A>(
    schema: Schema.Decoder<A>,
    request: HttpClientRequest.HttpClientRequest,
    perSecond?: number,
  ) => {
    const path = request.url;
    const execute = client.execute(request);
    return (
      perSecond === undefined
        ? execute
        : execute.pipe(
            withRateLimiter({
              key: `attio-${perSecond}`,
              limit: perSecond,
              window: "1 second",
              algorithm: "token-bucket",
            }),
          )
    ).pipe(
      Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
      Effect.mapError(
        (error) =>
          new ConnectorError({
            message: `Attio API request ${error._tag === "TimeoutError" ? "timed out" : "failed"} for ${path}`,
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
                    message: `Attio API response for ${path} does not match the schema`,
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
  };

  const get = <A>(
    schema: Schema.Decoder<A>,
    path: string,
    params: Params = {},
    perSecond?: number,
  ) =>
    send(
      schema,
      HttpClientRequest.get(path).pipe(HttpClientRequest.setUrlParams(params)),
      perSecond,
    );

  const cursorPages = <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly paging: Paging },
  ) => {
    const { params = {}, paging, itemsIn, perSecond } = request;
    const items = Schema.Array(item);
    return Stream.paginate(Option.none<string>(), (cursor) => {
      const pageParams = {
        ...params,
        limit: paging.size,
        ...Option.match(cursor, { onNone: () => ({}), onSome: (value) => ({ cursor: value }) }),
      };
      const body =
        itemsIn === "data.comments"
          ? get(
              Schema.Struct({
                data: Schema.Struct({ comments: items }),
                ...CursorPageSchema.fields,
              }),
              path,
              pageParams,
              perSecond,
            ).pipe(Effect.map(({ data, pagination }) => ({ data: data.comments, pagination })))
          : get(
              Schema.Struct({ data: items, ...CursorPageSchema.fields }),
              path,
              pageParams,
              perSecond,
            );
      return body.pipe(
        Effect.map(({ data, pagination }) => {
          const next = Option.fromNullishOr(pagination.next_cursor);
          return [data, Option.map(next, Option.some)] as const;
        }),
      );
    });
  };

  const offsetPages = <A>(
    item: Schema.Decoder<A>,
    path: string,
    request: ListRequest & { readonly paging: Paging },
  ) => {
    const { params = {}, paging, perSecond } = request;
    const page = Schema.Struct({ data: Schema.Array(item) });
    const { kind, size } = paging;
    return Stream.paginate(0, (offset) =>
      (kind === "query"
        ? send(
            page,
            HttpClientRequest.post(path).pipe(
              HttpClientRequest.bodyJsonUnsafe({ ...params, limit: size, offset }),
            ),
            perSecond,
          )
        : get(page, path, { ...params, limit: size, offset }, perSecond)
      ).pipe(
        Effect.map(
          ({ data }) =>
            [data, data.length < size ? Option.none() : Option.some(offset + size)] as const,
        ),
      ),
    );
  };

  const list = <A>(item: Schema.Decoder<A>, path: string, request: ListRequest = {}) => {
    const { paging, max } = request;
    if (paging === undefined) {
      return get(
        Schema.Struct({ data: Schema.Array(item) }),
        path,
        request.params,
        request.perSecond,
      ).pipe(Effect.map((body) => body.data));
    }
    const rows =
      paging.kind === "cursor"
        ? cursorPages(item, path, { ...request, paging })
        : offsetPages(item, path, { ...request, paging });
    return Stream.runCollect(max === undefined ? rows : Stream.take(rows, max));
  };

  return AttioClient.of({
    one: (item, path) =>
      get(Schema.Struct({ data: item }), path).pipe(Effect.map((body) => body.data)),
    list,
  });
});

const RateLimiterLive = RateLimiter.layer.pipe(Layer.provide(RateLimiter.layerStoreMemory));

export const layer = (
  config: AttioConfig,
): Layer.Layer<AttioClient, never, HttpClient.HttpClient> =>
  Layer.effect(AttioClient)(make(config)).pipe(Layer.provide(RateLimiterLive));

export const layerConfig = (
  config: Config.Wrap<AttioConfig>,
): Layer.Layer<AttioClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
