import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Ref, Schema } from "effect";

import {
  type ChargebeeClientService,
  type ListRequest,
  RawRecord,
  withCustomFields,
} from "../src/client/client";
import { ChargebeeClient, ChargebeeConnector } from "../src/index";

export type Call = {
  readonly method: "list" | "page";
  readonly path: string;
  readonly request: ListRequest & { readonly offset?: Option.Option<string> };
};

/** A client that answers each call with the records from `respond`, decoded like the real one. */
export const makeConnector = (respond: (call: Call) => ReadonlyArray<unknown>) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const answer = <A>(item: Schema.Decoder<A>, call: Call) =>
      Ref.update(calls, (all) => [...all, call]).pipe(
        Effect.andThen(Effect.sync(() => respond(call))),
        Effect.flatMap(Schema.decodeUnknownEffect(Schema.Array(RawRecord))),
        Effect.flatMap((records) =>
          Schema.decodeUnknownEffect(Schema.Array(item))(records.map(withCustomFields)),
        ),
        Effect.mapError((cause) => new ConnectorError({ message: "fixture", cause })),
      );
    const client: ChargebeeClientService = {
      list: (item, path, request) => answer(item, { method: "list", path, request }),
      page: (item, path, request) =>
        answer(item, { method: "page", path, request }).pipe(
          Effect.map((items) => ({ items, next: Option.none() })),
        ),
    };
    const connector = yield* ChargebeeConnector.make().pipe(
      Effect.provideService(ChargebeeClient.ChargebeeClient, client),
    );
    const resource = (name: string) => connector.resources.find((item) => item.name === name);
    return { resource, calls: Ref.get(calls) };
  });
