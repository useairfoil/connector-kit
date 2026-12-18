import { Connector, Resource } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { DatabuddyConfig } from "./manifest";

import * as DatabuddyClient from "./client/client";
import { eventEntity } from "./resources/events/resource";
import {
  customEvents,
  engagement,
  errors,
  events,
  outgoingLinks,
  webVitals,
} from "./resources/events/specs";
import { websites } from "./resources/websites";
export { DatabuddyConfigDef, manifest } from "./manifest";
export type { DatabuddyConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (config: DatabuddyConfig) {
  const client = yield* DatabuddyClient.DatabuddyClient;

  return Connector.define({
    name: "producer-databuddy",
    title: "Databuddy",
    resources: [
      websites(client),
      Resource.entity(eventEntity(client, config, events)),
      Resource.entity(eventEntity(client, config, customEvents)),
      Resource.entity(eventEntity(client, config, engagement)),
      Resource.entity(eventEntity(client, config, errors)),
      Resource.entity(eventEntity(client, config, webVitals)),
      Resource.entity(eventEntity(client, config, outgoingLinks)),
    ],
  });
});

export type DatabuddyConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class DatabuddyConnector extends Context.Service<
  DatabuddyConnector,
  DatabuddyConnectorRuntime
>()("@useairfoil/producer-databuddy/DatabuddyConnector") {}

export const layer = (config: DatabuddyConfig) =>
  Layer.effect(DatabuddyConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "databuddy" })),
  ).pipe(Layer.provide(DatabuddyClient.layer(config)));

export const layerConfig = (config: Config.Wrap<DatabuddyConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
