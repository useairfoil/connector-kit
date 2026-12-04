import { ConnectorError, Metrics, Telemetry } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer, Option, Schema } from "effect";
import { HttpClient, HttpClientRequest, HttpClientResponse } from "effect/http";

import { manifest, type TemplateConnectionConfig } from "./manifest";

const maxRetries = 5;
const retryBaseDelay = Duration.millis(250);
const requestTimeout = Duration.minutes(2);

export type TemplateListPage<A> = {
  readonly items: ReadonlyArray<A>;
  readonly hasMore: boolean;
};

export type TemplateApiClientService = {
  readonly fetchList: <A>(
    schema: Schema.Decoder<A>,
    path: string,
    options: { readonly page: number; readonly limit: number },
  ) => Effect.Effect<TemplateListPage<A>, ConnectorError>;
};

export class TemplateApiClient extends Context.Service<
  TemplateApiClient,
  TemplateApiClientService
>()("@useairfoil/producer-template/TemplateApiClient") {}

export const make = Effect.fnUntraced(function* (config: TemplateConnectionConfig) {
  const baseClient = (yield* HttpClient.HttpClient).pipe(
    HttpClient.mapRequest(HttpClientRequest.prependUrl(config.apiBaseUrl)),
    HttpClient.mapRequest(HttpClientRequest.acceptJson),
  );
  const client = Option.match(config.apiToken, {
    onNone: () => baseClient,
    onSome: (token) => baseClient.pipe(HttpClient.mapRequest(HttpClientRequest.bearerToken(token))),
  }).pipe(
    HttpClient.filterStatusOk,
    HttpClient.transform((effect) => Effect.timeout(effect, requestTimeout)),
    HttpClient.retryTransient({
      schedule: Metrics.retrySchedule({
        connector: manifest.name,
        baseDelay: retryBaseDelay,
        times: maxRetries,
      }),
    }),
  );

  const fetchList = <A>(
    schema: Schema.Decoder<A>,
    path: string,
    options: { readonly page: number; readonly limit: number },
  ) =>
    Effect.gen(function* () {
      const response = yield* client
        .get(path, { urlParams: { _page: options.page, _limit: options.limit } })
        .pipe(
          Effect.tapError((error) => Telemetry.annotateError("api_http", error)),
          Effect.mapError(
            (error) =>
              new ConnectorError({
                message: `Template API request failed for ${path}`,
                cause: error,
              }),
          ),
        );
      const items = yield* HttpClientResponse.schemaBodyJson(Schema.Array(schema))(response).pipe(
        Effect.tapError((error) => Telemetry.annotateError("api_decode", error)),
        Effect.mapError(
          (error) =>
            new ConnectorError({
              message: `Template API returned an unusable response for ${path}`,
              cause: error,
            }),
        ),
      );
      return { items, hasMore: items.length === options.limit };
    }).pipe(
      Effect.withSpan(Telemetry.SpanName.apiFetch, {
        kind: "client",
        attributes: { [Telemetry.Attr.apiPath]: path },
      }),
    );

  return TemplateApiClient.of({ fetchList });
});

export const layer = (
  config: TemplateConnectionConfig,
): Layer.Layer<TemplateApiClient, never, HttpClient.HttpClient> =>
  Layer.effect(TemplateApiClient)(make(config));

export const layerConfig = (
  config: Config.Wrap<TemplateConnectionConfig>,
): Layer.Layer<TemplateApiClient, Config.ConfigError, HttpClient.HttpClient> =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
