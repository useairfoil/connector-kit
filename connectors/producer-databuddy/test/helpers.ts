import { ConnectorError } from "@useairfoil/connector-kit";
import { ConfigProvider, Effect, Layer, Ref, Schema } from "effect";

import type { DatabuddyClientService, SqlRequest } from "../src/client/client";

import { DatabuddyClient, DatabuddyConnector } from "../src/index";
import { SqlResponseSchema, WebsitesResponseSchema } from "../src/schemas/api";
import { websitesResponse } from "./fixtures/responses";

export const testConfig = (extra: Readonly<Record<string, string>> = {}) =>
  ConfigProvider.layer(ConfigProvider.fromUnknown({ DATABUDDY_API_KEY: "dbdy_test", ...extra }));

export type FakeQueries = (name: string, request: SqlRequest) => unknown;

const describeRequest = (name: string, request: SqlRequest) => {
  const { start, end, afterTime, afterId } = request.params;
  const iso = (value: string | number | undefined) =>
    value === undefined ? "" : new Date(Number(value)).toISOString();
  const kind = request.sql.includes("minOrNull") ? "first" : `page of ${request.limit}`;
  return `${name} ${kind} ${iso(start)} to ${iso(end)}${afterTime === undefined ? "" : ` after ${iso(afterTime)} ${afterId}`}`;
};

export const makeFakeClient = (fake: FakeQueries, websites: unknown = websitesResponse) =>
  Effect.gen(function* () {
    const requests = yield* Ref.make<ReadonlyArray<string>>([]);
    const fixtureError = (name: string) => (cause: Schema.SchemaError) =>
      new ConnectorError({ message: `Fixture for ${name} does not decode`, cause });
    const client: DatabuddyClientService = {
      listWebsites: Ref.update(requests, (current) => [...current, "websites"]).pipe(
        Effect.andThen(Schema.decodeUnknownEffect(WebsitesResponseSchema)(websites)),
        Effect.map((response) => response.websites),
        Effect.mapError(fixtureError("websites")),
      ),
      query: (name, request) =>
        Ref.update(requests, (current) => [...current, describeRequest(name, request)]).pipe(
          Effect.andThen(Schema.decodeUnknownEffect(SqlResponseSchema)(fake(name, request))),
          Effect.mapError(fixtureError(name)),
        ),
    };
    return { client, requests: Ref.get(requests) };
  });

export const connectorLayer = (
  client: DatabuddyClientService,
  extra: Readonly<Record<string, string>> = {},
) =>
  Layer.effect(DatabuddyConnector.DatabuddyConnector)(
    DatabuddyConnector.DatabuddyConfigDef.config.pipe(Effect.flatMap(DatabuddyConnector.make)),
  ).pipe(
    Layer.provide(Layer.succeed(DatabuddyClient.DatabuddyClient)(client)),
    Layer.provide(testConfig(extra)),
  );

export const plain = (value: unknown): unknown =>
  JSON.parse(
    JSON.stringify(value, (_key, item) => (item instanceof Map ? Object.fromEntries(item) : item)),
  );
