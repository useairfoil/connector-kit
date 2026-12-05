import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { IcsConfig } from "./manifest";

import * as IcsClient from "./client/client";
import { manifest } from "./manifest";
import { icsFeed } from "./resources/feed";
export { IcsConfigDef, manifest } from "./manifest";
export type { IcsConfig } from "./manifest";

export const make = Effect.fnUntraced(function* () {
  const client = yield* IcsClient.IcsClient;
  const { resources, changes } = yield* icsFeed(client);

  return Connector.define({ name: manifest.name, title: manifest.title, resources, changes });
});

export type IcsConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class IcsConnector extends Context.Service<IcsConnector, IcsConnectorRuntime>()(
  "@useairfoil/producer-ics/IcsConnector",
) {}

export const layer = (config: IcsConfig) =>
  Layer.effect(IcsConnector)(make().pipe(Effect.annotateLogs({ component: "ics" }))).pipe(
    Layer.provide(IcsClient.layer(config)),
  );

export const layerConfig = (config: Config.Wrap<IcsConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
