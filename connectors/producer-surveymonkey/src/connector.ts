import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { SurveyMonkeyConfig } from "./manifest";

import * as SurveyMonkeyClient from "./client/client";
import { manifest } from "./manifest";
import {
  makeFolders,
  makeGroupMembers,
  makeGroups,
  makeRoles,
  makeUsers,
  makeWebhooks,
  makeWorkgroupMembers,
  makeWorkgroups,
  makeWorkgroupShares,
} from "./resources/account";
import { makeCollectors, makeMessages, makeRecipients } from "./resources/collectors";
import {
  makeContactFields,
  makeContactListMembers,
  makeContactLists,
  makeContacts,
} from "./resources/contacts";
import { makeContext } from "./resources/context";
import {
  makeCategories,
  makeLanguages,
  makeTeamTemplates,
  makeTemplates,
} from "./resources/library";
import { surveyFeed } from "./resources/surveys";
export { SurveyMonkeyConfigDef, manifest } from "./manifest";
export type { SurveyMonkeyConfig } from "./manifest";

export const make = Effect.fnUntraced(function* () {
  const context = yield* makeContext(yield* SurveyMonkeyClient.SurveyMonkeyClient);
  const { resources, changes } = yield* surveyFeed(context);

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      ...resources,
      yield* makeCollectors(context),
      yield* makeMessages(context),
      yield* makeRecipients(context),
      yield* makeContacts(context),
      yield* makeContactLists(context),
      yield* makeContactListMembers(context),
      yield* makeContactFields(context),
      yield* makeFolders(context),
      yield* makeWebhooks(context),
      yield* makeUsers(context),
      yield* makeGroups(context),
      yield* makeGroupMembers(context),
      yield* makeWorkgroups(context),
      yield* makeWorkgroupMembers(context),
      yield* makeWorkgroupShares(context),
      yield* makeRoles(context),
      yield* makeCategories(context),
      yield* makeTemplates(context),
      yield* makeTeamTemplates(context),
      yield* makeLanguages(context),
    ],
    changes,
  });
});

export type SurveyMonkeyConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class SurveyMonkeyConnector extends Context.Service<
  SurveyMonkeyConnector,
  SurveyMonkeyConnectorRuntime
>()("@useairfoil/producer-surveymonkey/SurveyMonkeyConnector") {}

export const layer = (config: SurveyMonkeyConfig) =>
  Layer.effect(SurveyMonkeyConnector)(
    make().pipe(Effect.annotateLogs({ component: "surveymonkey" })),
  ).pipe(Layer.provide(SurveyMonkeyClient.layer(config)));

export const layerConfig = (config: Config.Wrap<SurveyMonkeyConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
