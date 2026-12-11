import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Redacted, Ref, Schema } from "effect";

import type { IntercomClientService } from "../src/client/client";

import { IntercomClient, IntercomConnector } from "../src/index";

export type Call = { readonly method: string; readonly path: string; readonly body?: unknown };

/**
 * A client that answers each call from `respond`, decoded with the caller's
 * schema like the real client. Lists and searches answer an array of items.
 */
export const makeConnector = (respond: (call: Call) => unknown) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const answer = <A>(schema: Schema.Decoder<A>, call: Call) =>
      Ref.update(calls, (all) => [...all, call]).pipe(
        Effect.andThen(Effect.sync(() => respond(call))),
        Effect.flatMap(Schema.decodeUnknownEffect(schema)),
        Effect.mapError((cause) => new ConnectorError({ message: "fixture", cause })),
      );
    const client: IntercomClientService = {
      get: (schema, path) => answer(schema, { method: "GET", path }),
      find: (schema, path) => answer(schema, { method: "GET", path }).pipe(Effect.map(Option.some)),
      list: (item, path) => answer(Schema.Array(item), { method: "GET", path }),
      listIfFound: (item, path) =>
        answer(Schema.Array(item), { method: "GET", path }).pipe(Effect.map(Option.some)),
      search: (item, path, options) =>
        answer(Schema.Array(item), { method: "POST", path, body: options.query }).pipe(
          Effect.map((items) => ({ items, next: Option.none() })),
        ),
      post: (schema, path, body) => answer(schema, { method: "POST", path, body }),
    };
    const connector = yield* IntercomConnector.make({
      accessToken: Redacted.make("token"),
      region: "us",
      customObjects: Option.some("Order"),
      clientSecret: Option.some(Redacted.make("secret")),
    }).pipe(Effect.provideService(IntercomClient.IntercomClient, client));
    return {
      connector,
      resource: (name: string) => connector.resources.find((resource) => resource.name === name),
      calls: Ref.get(calls),
    };
  });
