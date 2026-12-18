import { ConnectorError } from "@useairfoil/connector-kit";
import { ConfigProvider, Effect, Layer, Ref, Schema } from "effect";

import type { QueryRequest, SearchConsoleClientService } from "../src/client/client";

import { SearchConsoleClient, SearchConsoleConnector } from "../src/index";
import {
  InspectResponseSchema,
  QueryResponseSchema,
  SitemapsResponseSchema,
} from "../src/schemas/api";
import { inspectResponse, sitemapsResponse } from "./fixtures/responses";

export const siteUrl = "sc-domain:example.com";

export const testConfig = (extra: Readonly<Record<string, string>> = {}) =>
  ConfigProvider.layer(
    ConfigProvider.fromUnknown({
      GSC_SITE_URL: siteUrl,
      GSC_CLIENT_EMAIL: "reader@test.iam.gserviceaccount.com",
      GSC_PRIVATE_KEY: "unused",
      ...extra,
    }),
  );

export type FakeQueries = (name: string, request: QueryRequest) => unknown;

export const makeFakeClient = (fake: FakeQueries, sitemaps: unknown = sitemapsResponse) =>
  Effect.gen(function* () {
    const requests = yield* Ref.make<ReadonlyArray<string>>([]);
    const fixtureError = (name: string) => (cause: Schema.SchemaError) =>
      new ConnectorError({ message: `Fixture for ${name} does not decode`, cause });
    const client: SearchConsoleClientService = {
      query: (name, request) =>
        Ref.update(requests, (current) => [
          ...current,
          `${name} ${request.day} ${request.type} +${request.startRow}`,
        ]).pipe(
          Effect.andThen(Schema.decodeUnknownEffect(QueryResponseSchema)(fake(name, request))),
          Effect.mapError(fixtureError(name)),
        ),
      listSitemaps: Ref.update(requests, (current) => [...current, "sitemaps"]).pipe(
        Effect.andThen(Schema.decodeUnknownEffect(SitemapsResponseSchema)(sitemaps)),
        Effect.map((response) => response.sitemap ?? []),
        Effect.mapError(fixtureError("sitemaps")),
      ),
      inspect: (url) =>
        Ref.update(requests, (current) => [...current, `inspect ${url}`]).pipe(
          Effect.andThen(Schema.decodeUnknownEffect(InspectResponseSchema)(inspectResponse(url))),
          Effect.map((response) => response.inspectionResult),
          Effect.mapError(fixtureError("inspect")),
        ),
    };
    return { client, requests: Ref.get(requests) };
  });

export const connectorLayer = (
  client: SearchConsoleClientService,
  extra: Readonly<Record<string, string>> = {},
) =>
  Layer.effect(SearchConsoleConnector.SearchConsoleConnector)(
    SearchConsoleConnector.SearchConsoleConfigDef.config.pipe(
      Effect.flatMap(SearchConsoleConnector.make),
    ),
  ).pipe(
    Layer.provide(Layer.succeed(SearchConsoleClient.SearchConsoleClient)(client)),
    Layer.provide(testConfig(extra)),
  );

export const plain = (value: unknown): unknown =>
  JSON.parse(JSON.stringify(value, (_key, item) => (typeof item === "bigint" ? `${item}n` : item)));
