import { Connector, Resource } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer, Option, Redacted } from "effect";

import * as IntercomClient from "./client/client";
import {
  IntercomConnectionConfigDef,
  type IntercomConfig,
  type IntercomConnectionConfig,
  type IntercomWebhookConfig,
} from "./manifest";
import { makeCompanies, makeCompanyNotes } from "./resources/companies";
import {
  makeContactActivities,
  makeContactNotes,
  makeContacts,
  makeContactSegments,
  makeDataEvents,
} from "./resources/contacts";
import {
  makeArticles,
  makeArticleVersions,
  makeContentImportSources,
  makeContentSnippets,
  makeCustomObjectInstances,
  makeDataConnectorExecutions,
  makeDataConnectors,
  makeDataConnectorVersions,
  makeDynamicContents,
  makeExternalPages,
  makeFolders,
  makeHelpCenterCollections,
  makeHelpCenterRedirects,
  makeHelpCenters,
  makeInternalArticles,
  makeNewsfeeds,
  makeNewsItems,
} from "./resources/content";
import { makeConversations } from "./resources/conversations";
import { makeTickets } from "./resources/tickets";
import {
  makeActivityLogs,
  makeAdmins,
  makeAudiences,
  makeAwayStatusReasons,
  makeBrands,
  makeConversationAttributes,
  makeDataAttributes,
  makeEmailSettings,
  makeMacros,
  makeOfficeHoursExceptions,
  makeOfficeHoursSchedules,
  makeRoles,
  makeSegments,
  makeSubscriptionTypes,
  makeTags,
  makeTeamMetrics,
  makeTeams,
  makeTicketStates,
  makeTicketTypes,
} from "./resources/workspace";
import { ContentStatSchema } from "./schemas/content";
import { makeWebhookRoute } from "./webhook/route";

export { IntercomConfigDef, manifest } from "./manifest";
export type { IntercomConfig, IntercomWebhookConfig } from "./manifest";

const build = Effect.fnUntraced(function* (config: IntercomConnectionConfig) {
  const client = yield* IntercomClient.IntercomClient;
  const customObjectTypes = Option.match(config.customObjects, {
    onNone: () => [],
    onSome: (text) =>
      text
        .split(",")
        .map((name) => name.trim())
        .filter((name) => name !== ""),
  });

  const ContentStats = Resource.entity({
    name: "content_stats",
    rowSchema: ContentStatSchema,
    version: "created_at",
    // Only webhooks send these, so there is nothing to read.
    check: Effect.void,
    webhook: { schema: ContentStatSchema, handler: ({ payload }) => Effect.succeed([payload]) },
  });
  const connector = Connector.define({
    name: "producer-intercom",
    title: "Intercom",
    resources: [
      yield* makeContacts(client),
      makeContactNotes(client),
      yield* makeContactSegments(client),
      makeContactActivities(client),
      makeDataEvents(client),
      makeCompanies(client),
      makeCompanyNotes(client),
      ...makeConversations(client),
      ...makeTickets(client),
      ContentStats,
      makeActivityLogs(client),
      yield* makeAdmins(client),
      yield* makeTeams(client),
      yield* makeTeamMetrics(client),
      yield* makeRoles(client),
      yield* makeAwayStatusReasons(client),
      yield* makeOfficeHoursSchedules(client),
      yield* makeOfficeHoursExceptions(client),
      yield* makeTags(client),
      yield* makeSegments(client),
      yield* makeDataAttributes(client),
      yield* makeConversationAttributes(client),
      yield* makeSubscriptionTypes(client),
      ...(yield* makeTicketTypes(client)),
      yield* makeTicketStates(client),
      yield* makeMacros(client),
      yield* makeHelpCenters(client),
      yield* makeHelpCenterCollections(client),
      yield* makeHelpCenterRedirects(client),
      yield* makeArticles(client),
      makeArticleVersions(client),
      yield* makeInternalArticles(client),
      yield* makeFolders(client),
      yield* makeContentSnippets(client),
      yield* makeDynamicContents(client),
      yield* makeNewsItems(client),
      yield* makeNewsfeeds(client),
      yield* makeAudiences(client),
      yield* makeBrands(client),
      yield* makeEmailSettings(client),
      yield* makeDataConnectors(client),
      makeDataConnectorVersions(client),
      makeDataConnectorExecutions(client),
      yield* makeCustomObjectInstances(client, customObjectTypes),
      yield* makeExternalPages(client),
      yield* makeContentImportSources(client),
    ],
  });

  return {
    connector,
    webhooks: (webhookConfig: IntercomWebhookConfig) =>
      Effect.succeed(
        Option.toArray(webhookConfig.clientSecret).map((secret) =>
          makeWebhookRoute({
            secret: Redacted.value(secret),
            resources: new Map(connector.resources.map((resource) => [resource.name, resource])),
          }),
        ),
      ),
  };
});

const buildFromConfig = IntercomConnectionConfigDef.config.pipe(Effect.flatMap(build));

export const resources = buildFromConfig.pipe(Effect.map(({ connector }) => connector.resources));

export const webhooks = (config: IntercomWebhookConfig) =>
  buildFromConfig.pipe(Effect.flatMap((built) => built.webhooks(config)));

export const make = Effect.fnUntraced(function* (config: IntercomConfig) {
  const built = yield* build(config);
  const webhooks = yield* built.webhooks(config);

  return Connector.define({ ...built.connector, webhooks });
});

export type IntercomConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class IntercomConnector extends Context.Service<
  IntercomConnector,
  IntercomConnectorRuntime
>()("@useairfoil/producer-intercom/IntercomConnector") {}

export const layer = (config: IntercomConfig) =>
  Layer.effect(IntercomConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "intercom" })),
  ).pipe(Layer.provide(IntercomClient.layer(config)));

export const layerConfig = (config: Config.Wrap<IntercomConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
