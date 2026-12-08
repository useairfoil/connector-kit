import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { AttioConfig } from "./manifest";

import * as AttioClient from "./client/client";
import { manifest } from "./manifest";
import {
  makeCallRecordings,
  makeComments,
  makeMeetings,
  makeNotes,
  makeTasks,
} from "./resources/activity";
import {
  makeActivityRecords,
  makeCustomObjectRecords,
  makeListEntries,
  makeStandardRecords,
} from "./resources/records";
import {
  makeActivities,
  makeAttributes,
  makeLists,
  makeObjects,
  makeSelectOptions,
  makeStatuses,
  makeViews,
  makeWebhooks,
  makeWorkspaceMembers,
} from "./resources/setup";
export { AttioConfigDef, manifest } from "./manifest";
export type { AttioConfig } from "./manifest";

export const make = Effect.gen(function* () {
  const client = yield* AttioClient.AttioClient;

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      yield* makeWorkspaceMembers(client),
      yield* makeObjects(client),
      yield* makeLists(client),
      yield* makeAttributes(client),
      yield* makeSelectOptions(client),
      yield* makeStatuses(client),
      yield* makeViews(client),
      yield* makeActivities(client),
      yield* makeWebhooks(client),
      ...(yield* makeStandardRecords(client)),
      yield* makeCustomObjectRecords(client),
      yield* makeListEntries(client),
      yield* makeActivityRecords(client),
      yield* makeNotes(client),
      yield* makeTasks(client),
      yield* makeComments(client),
      yield* makeMeetings(client),
      yield* makeCallRecordings(client),
    ],
  });
});

export type AttioConnectorRuntime = Effect.Success<typeof make>;

export class AttioConnector extends Context.Service<AttioConnector, AttioConnectorRuntime>()(
  "@useairfoil/producer-attio/AttioConnector",
) {}

export const layer = (config: AttioConfig) =>
  Layer.effect(AttioConnector)(make.pipe(Effect.annotateLogs({ component: "attio" }))).pipe(
    Layer.provide(AttioClient.layer(config)),
  );

export const layerConfig = (config: Config.Wrap<AttioConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
