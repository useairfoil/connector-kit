import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer, Option } from "effect";

import type { MixpanelConfig } from "./manifest";

import * as MixpanelClient from "./client/client";
import { manifest } from "./manifest";
import { makeEvents } from "./resources/events";
import {
  makeCohortMembers,
  makeCohorts,
  makeGroupProfiles,
  makeUserProfiles,
} from "./resources/profiles";
import { makeProjectResources } from "./resources/project";
export { manifest, MixpanelConfigDef } from "./manifest";
export type { MixpanelConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (
  config: Pick<MixpanelConfig, "startDate" | "lookbackDays" | "groupIds">,
) {
  const client = yield* MixpanelClient.MixpanelClient;
  const groupIds = Option.match(config.groupIds, {
    onNone: () => [],
    onSome: (ids) =>
      ids
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id !== ""),
  });

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      makeEvents(client, config),
      makeUserProfiles(client),
      makeGroupProfiles(client, groupIds),
      yield* makeCohorts(client),
      makeCohortMembers(client),
      ...(yield* makeProjectResources(client)),
    ],
  });
});

export type MixpanelConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class MixpanelConnector extends Context.Service<
  MixpanelConnector,
  MixpanelConnectorRuntime
>()("@useairfoil/producer-mixpanel/MixpanelConnector") {}

export const layer = (config: MixpanelConfig) =>
  Layer.effect(MixpanelConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "mixpanel" })),
  ).pipe(Layer.provide(MixpanelClient.layer(config)));

export const layerConfig = (config: Config.Wrap<MixpanelConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
