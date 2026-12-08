import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Ref, Schema } from "effect";

import type { ListRequest, MailchimpClientService } from "../src/client/client";

import { MailchimpClient, MailchimpConnector } from "../src/index";

export type Call = {
  readonly method: "list" | "page";
  readonly path: string;
  readonly request: ListRequest & { readonly offset?: number };
};

/** A client that answers each call with the items from `respond`, decoded like the real one. */
export const makeConnector = (respond: (call: Call) => unknown, lookbackDays = 30) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const answer = <A>(item: Schema.Decoder<A>, call: Call) =>
      Ref.update(calls, (all) => [...all, call]).pipe(
        Effect.andThen(Effect.sync(() => respond(call))),
        Effect.flatMap((data) => Schema.decodeUnknownEffect(Schema.Array(item))(data)),
        Effect.mapError((cause) => new ConnectorError({ message: "fixture", cause })),
      );
    const client: MailchimpClientService = {
      list: (item, path, request) => answer(item, { method: "list", path, request }),
      page: (item, path, request) => answer(item, { method: "page", path, request }),
    };
    const connector = yield* MailchimpConnector.make({ lookbackDays }).pipe(
      Effect.provideService(MailchimpClient.MailchimpClient, client),
    );
    const resource = (name: string) => connector.resources.find((item) => item.name === name);
    return { resource, calls: Ref.get(calls) };
  });
