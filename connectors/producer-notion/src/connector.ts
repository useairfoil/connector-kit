import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer, Option, Redacted } from "effect";

import type { NotionConfig, NotionWebhookConfig } from "./manifest";

import * as NotionClient from "./client/client";
import { makeAgents, makeAgentSessionEvents, makeAgentSessions } from "./resources/agents";
import { makeBlocks, makeComments } from "./resources/content";
import { makeDatabases, makeDataSources, makeTemplates, makeViews } from "./resources/databases";
import { makePageMarkdown, makePages } from "./resources/pages";
import { makeCustomEmojis, makeUsers } from "./resources/workspace";
import { makeWebhookRoute } from "./webhook/route";

export { NotionConfigDef, manifest } from "./manifest";
export type { NotionConfig, NotionWebhookConfig } from "./manifest";

const build = Effect.gen(function* () {
  const client = yield* NotionClient.NotionClient;
  const connector = Connector.define({
    name: "producer-notion",
    title: "Notion",
    resources: [
      makePages(client),
      makeBlocks(client),
      makeComments(client),
      makePageMarkdown(client),
      yield* makeDataSources(client),
      yield* makeDatabases(client),
      yield* makeTemplates(client),
      yield* makeViews(client),
      yield* makeUsers(client),
      yield* makeCustomEmojis(client),
      yield* makeAgents(client),
      makeAgentSessions(client),
      makeAgentSessionEvents(client),
    ],
  });

  return {
    connector,
    webhooks: (webhookConfig: NotionWebhookConfig) =>
      Effect.succeed([
        makeWebhookRoute({
          secret: Option.map(webhookConfig.verificationToken, Redacted.value),
          resources: new Map(connector.resources.map((resource) => [resource.name, resource])),
        }),
      ]),
  };
});

export const resources = build.pipe(Effect.map(({ connector }) => connector.resources));

export const webhooks = (config: NotionWebhookConfig) =>
  build.pipe(Effect.flatMap((built) => built.webhooks(config)));

export const make = Effect.fnUntraced(function* (config: NotionConfig) {
  const built = yield* build;
  const webhooks = yield* built.webhooks(config);

  return Connector.define({ ...built.connector, webhooks });
});

export type NotionConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class NotionConnector extends Context.Service<NotionConnector, NotionConnectorRuntime>()(
  "@useairfoil/producer-notion/NotionConnector",
) {}

export const layer = (config: NotionConfig) =>
  Layer.effect(NotionConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "notion" })),
  ).pipe(Layer.provide(NotionClient.layer(config)));

export const layerConfig = (config: Config.Wrap<NotionConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
