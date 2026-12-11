import { Effect, Option, Redacted, Stream } from "effect";

import type { NotionClientService } from "../src/client/client";

import { NotionClient, NotionConnector } from "../src/index";

const unused = Effect.die("The test made an API call");

/** The connector with a client that must not be called. */
export const makeConnector = Effect.gen(function* () {
  const client: NotionClientService = {
    get: () => unused,
    find: () => unused,
    page: () => unused,
    stream: () => Stream.fromEffect(unused),
  };
  const connector = yield* NotionConnector.make({
    accessToken: Redacted.make("token"),
    plan: "standard",
    verificationToken: Option.none(),
  }).pipe(Effect.provideService(NotionClient.NotionClient, client));
  return {
    connector,
    resource: (name: string) => connector.resources.find((resource) => resource.name === name),
  };
});
