import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Ref, Schema } from "effect";

import type { Params, SurveyMonkeyClientService } from "../src/client/client";

import { SurveyMonkeyClient, SurveyMonkeyConnector } from "../src/index";

export type Call = { readonly path: string; readonly params?: Params };

/** A client that answers each call with `respond`, decoded like the real one. */
export const makeConnector = (respond: (call: Call) => unknown) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const answer = <A>(schema: Schema.Decoder<A>, call: Call) =>
      Ref.update(calls, (all) => [...all, call]).pipe(
        Effect.andThen(Effect.sync(() => respond(call))),
        Effect.flatMap(Schema.decodeUnknownEffect(schema)),
        Effect.mapError((cause) => new ConnectorError({ message: "fixture", cause })),
      );
    const client: SurveyMonkeyClientService = {
      get: (schema, path, params) => answer(schema, { path, params }),
      list: (item, path, params) => answer(Schema.Array(item), { path, params }),
    };
    const connector = yield* SurveyMonkeyConnector.make().pipe(
      Effect.provideService(SurveyMonkeyClient.SurveyMonkeyClient, client),
    );
    const resource = (name: string) => connector.resources.find((item) => item.name === name);
    const takeCalls = Ref.getAndSet(calls, []).pipe(
      Effect.map((all) => all.map(({ path }) => path)),
    );
    return { connector, resource, takeCalls };
  });
