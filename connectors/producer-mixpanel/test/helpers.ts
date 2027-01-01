import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Ref, Schema } from "effect";

import type { MixpanelClientService, Params, Request } from "../src/client/client";

import { MixpanelClient, MixpanelConnector } from "../src/index";

export type Call =
  | { readonly method: "json"; readonly request: Request }
  | { readonly method: "export"; readonly params: Params };

/**
 * A client that answers each call from `respond`: the JSON body, or the
 * events of an export. It decodes them with the resource's schema, like the
 * real client.
 */
export const makeConnector = (
  respond: (call: Call) => unknown,
  config: Partial<MixpanelConnector.MixpanelConfig> = {},
) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const answer = <A>(schema: Schema.Decoder<A>, call: Call) =>
      Ref.update(calls, (all) => [...all, call]).pipe(
        Effect.andThen(Effect.sync(() => respond(call))),
        Effect.flatMap((value) => Schema.decodeUnknownEffect(schema)(value)),
        Effect.mapError((cause) => new ConnectorError({ message: "fixture", cause })),
      );
    const client: MixpanelClientService = {
      projectId: 1,
      workspaceId: 2,
      json: (schema, request) => answer(schema, { method: "json", request }),
      export: (event, params) => answer(Schema.Array(event), { method: "export", params }),
    };
    const connector = yield* MixpanelConnector.make({
      startDate: config.startDate ?? Option.none(),
      lookbackDays: config.lookbackDays ?? 5,
      groupIds: config.groupIds ?? Option.none(),
    }).pipe(Effect.provideService(MixpanelClient.MixpanelClient, client));
    const resource = (name: string) => connector.resources.find((item) => item.name === name);
    return { resource, calls: Ref.get(calls) };
  });
