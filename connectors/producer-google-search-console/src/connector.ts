import { Connector, Resource } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { SearchConsoleConfig } from "./manifest";

import * as SearchConsoleClient from "./client/client";
import { reportEntity } from "./resources/reports/resource";
import { pages, queries, searchAppearance, siteTotals } from "./resources/reports/specs";
import { sitemaps } from "./resources/sitemaps";
import { urlInspections } from "./resources/url-inspections";
export { SearchConsoleConfigDef, manifest } from "./manifest";
export type { SearchConsoleConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (config: SearchConsoleConfig) {
  const client = yield* SearchConsoleClient.SearchConsoleClient;

  return Connector.define({
    name: "producer-google-search-console",
    title: "Google Search Console",
    resources: [
      Resource.entity(reportEntity(client, config, siteTotals)),
      Resource.entity(reportEntity(client, config, pages)),
      Resource.entity(reportEntity(client, config, queries)),
      Resource.entity(reportEntity(client, config, searchAppearance)),
      sitemaps(client, config),
      urlInspections(client, config),
    ],
  });
});

export type SearchConsoleConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class SearchConsoleConnector extends Context.Service<
  SearchConsoleConnector,
  SearchConsoleConnectorRuntime
>()("@useairfoil/producer-google-search-console/SearchConsoleConnector") {}

export const layer = (config: SearchConsoleConfig) =>
  Layer.effect(SearchConsoleConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "google-search-console" })),
  ).pipe(Layer.provide(SearchConsoleClient.layer(config)));

export const layerConfig = (config: Config.Wrap<SearchConsoleConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
