import { ConnectorError } from "@useairfoil/connector-kit";
import { ConfigProvider, Effect, Layer, Ref, Schema } from "effect";

import type { LinkedInAdsClientService } from "../src/client/client";

import { LinkedInAdsClient, LinkedInAdsConnector } from "../src/index";

export const testConfig = (extra: Readonly<Record<string, string>> = {}) =>
  ConfigProvider.layer(
    ConfigProvider.fromUnknown({
      LINKEDIN_ADS_CLIENT_ID: "client",
      LINKEDIN_ADS_CLIENT_SECRET: "secret",
      LINKEDIN_ADS_REFRESH_TOKEN: "refresh",
      ...extra,
    }),
  );

/**
 * Answers a request with a response body, or a `ConnectorError` to fail it.
 * `query` is as sent, Rest.li and all.
 */
export type FakeApi = (path: string, query: Readonly<Record<string, string>>) => unknown;

const decode = <A>(name: string, schema: Schema.Decoder<A>, body: unknown) =>
  Schema.decodeUnknownEffect(schema)(body).pipe(
    Effect.mapError(
      (cause) => new ConnectorError({ message: `Fixture for ${name} does not decode`, cause }),
    ),
  );

/**
 * A client that answers from `fake` with the real schemas, and logs each
 * request as `path key=value ...`. `list` reads one page.
 */
export const makeFakeClient = (fake: FakeApi) =>
  Effect.gen(function* () {
    const requests = yield* Ref.make<ReadonlyArray<string>>([]);
    const answer = (path: string, query: ReadonlyArray<readonly [string, string]>) =>
      Ref.update(requests, (current) => [
        ...current,
        [path, ...query.map(([key, value]) => `${key}=${value}`)].join(" "),
      ]).pipe(
        Effect.flatMap(() => {
          const body = fake(path, Object.fromEntries(query));
          return body instanceof ConnectorError ? Effect.fail(body) : Effect.succeed(body);
        }),
      );

    const client: LinkedInAdsClientService = {
      get: (name, schema, path, query = []) =>
        answer(path, query).pipe(Effect.flatMap((body) => decode(name, schema, body))),
      list: (name, item, path, query) =>
        answer(path, query).pipe(
          Effect.flatMap((body) =>
            decode(name, Schema.Struct({ elements: Schema.Array(item) }), body),
          ),
          Effect.map(({ elements }) => elements),
        ),
    };
    return { client, requests: Ref.get(requests) };
  });

export const connectorLayer = (
  client: LinkedInAdsClientService,
  extra: Readonly<Record<string, string>> = {},
) =>
  Layer.effect(LinkedInAdsConnector.LinkedInAdsConnector)(
    LinkedInAdsConnector.LinkedInAdsConfigDef.config.pipe(
      Effect.flatMap(LinkedInAdsConnector.make),
    ),
  ).pipe(
    Layer.provide(Layer.succeed(LinkedInAdsClient.LinkedInAdsClient)(client)),
    Layer.provide(testConfig(extra)),
  );

/** Rows as JSON, with bigints as `12n`. */
export const plain = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (_key, item) => (typeof item === "bigint" ? `${item}n` : item)));
