import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Ref, Schema } from "effect";

import type { Params, RipplingClientService } from "../src/client/client";

import { RipplingClient, RipplingConnector } from "../src/index";

export type Call = {
  readonly path: string;
  readonly params: Params;
  readonly from: Option.Option<string>;
};

/**
 * A client that answers each page from `respond`, as `{ items, next }`. `list`
 * reads one page. It decodes them with the resource's schema, like the real
 * client.
 */
export const makeConnector = (respond: (call: Call) => unknown) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const page: RipplingClientService["page"] = (item, path, params, from) =>
      Ref.update(calls, (all) => [...all, { path, params, from }]).pipe(
        Effect.andThen(Effect.sync(() => respond({ path, params, from }))),
        Effect.flatMap((data) =>
          Schema.decodeUnknownEffect(
            Schema.Struct({ items: Schema.Array(item), next: Schema.Option(Schema.String) }),
          )(data).pipe(
            Effect.mapError((cause) => new ConnectorError({ message: "fixture", cause })),
          ),
        ),
      );
    const list: RipplingClientService["list"] = (item, path, params = {}) =>
      page(item, path, params, Option.none()).pipe(Effect.map(({ items }) => items));
    const connector = yield* RipplingConnector.make().pipe(
      Effect.provideService(RipplingClient.RipplingClient, { page, list }),
    );
    const resource = (name: string) => connector.resources.find((item) => item.name === name);
    const names = connector.resources.map(({ name }) => name);
    return { resource, names, calls: Ref.get(calls) };
  });

export const onePage = (items: ReadonlyArray<unknown>) => ({ items, next: Option.none() });

/** Answers each path with one page from `routes`, and every other path with no rows. */
export const byPath = (routes: Readonly<Record<string, ReadonlyArray<unknown>>>) => (call: Call) =>
  onePage(routes[call.path] ?? []);
