import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer, Option } from "effect";

import type { AmplitudeConfig } from "./manifest";

import * as AmplitudeClient from "./client/client";
import { manifest } from "./manifest";
import { makeCohortMembers } from "./resources/cohort-members";
import { makeEvents } from "./resources/events";
import { makeExperimentResources } from "./resources/experiment";
import { makeProjectResources } from "./resources/project";
import { makeReports } from "./resources/reports";
export { manifest, AmplitudeConfigDef } from "./manifest";
export type { AmplitudeConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (
  config: Pick<AmplitudeConfig, "startDate" | "groupTypes" | "cohortIds">,
) {
  const client = yield* AmplitudeClient.AmplitudeClient;
  const list = (value: Option.Option<string>) =>
    Option.match(value, {
      onNone: () => [],
      onSome: (items) =>
        items
          .split(",")
          .map((item) => item.trim())
          .filter((item) => item !== ""),
    });

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      makeEvents(client, config.startDate),
      ...makeReports(client, config.startDate),
      ...(yield* makeProjectResources(client, list(config.groupTypes))),
      yield* makeCohortMembers(client, list(config.cohortIds)),
      ...(yield* makeExperimentResources(client)),
    ],
  });
});

export type AmplitudeConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class AmplitudeConnector extends Context.Service<
  AmplitudeConnector,
  AmplitudeConnectorRuntime
>()("@useairfoil/producer-amplitude/AmplitudeConnector") {}

export const layer = (config: AmplitudeConfig) =>
  Layer.effect(AmplitudeConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "amplitude" })),
  ).pipe(Layer.provide(AmplitudeClient.layer(config)));

export const layerConfig = (config: Config.Wrap<AmplitudeConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
