import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Ref, Schema } from "effect";

import type { DeelClientService, ListRequest } from "../src/client/client";

import { DeelClient, DeelConnector } from "../src/index";

export type Call = {
  readonly method: "one" | "list" | "page";
  readonly path: string;
  readonly request: ListRequest & { readonly from?: Option.Option<string> };
};

/** Marks a record removed since its parent was listed. */
export const notFound = Symbol("notFound");

/**
 * A client that answers each call from `respond`: the `data` value for `one`
 * and `list`, or `{ items, next }` for `page`. It decodes them with the
 * resource's schema, like the real client.
 */
export const makeConnector = (respond: (call: Call) => unknown) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<Call>>([]);
    const answer = (call: Call) =>
      Ref.update(calls, (all) => [...all, call]).pipe(
        Effect.andThen(Effect.sync(() => respond(call))),
      );
    const decode = <A>(schema: Schema.Decoder<A>, value: unknown) =>
      Schema.decodeUnknownEffect(schema)(value).pipe(
        Effect.mapError((cause) => new ConnectorError({ message: "fixture", cause })),
      );
    const list = <A>(item: Schema.Decoder<A>, path: string, request: ListRequest = {}) =>
      answer({ method: "list", path, request }).pipe(
        Effect.flatMap((data) =>
          data === notFound
            ? Effect.fail(new ConnectorError({ message: `404 for ${path}` }))
            : decode(Schema.Array(item), data),
        ),
      );
    const client: DeelClientService = {
      oneIfFound: (item, path, request = {}) =>
        answer({ method: "one", path, request }).pipe(
          Effect.flatMap((data) =>
            data === notFound
              ? Effect.succeed(Option.none())
              : decode(item, data).pipe(Effect.map(Option.some)),
          ),
        ),
      list,
      listIfFound: (item, path, request = {}) =>
        answer({ method: "list", path, request }).pipe(
          Effect.flatMap((data) =>
            data === notFound ? Effect.succeed([]) : decode(Schema.Array(item), data),
          ),
        ),
      page: (item, path, request) =>
        answer({ method: "page", path, request }).pipe(
          Effect.flatMap((data) =>
            decode(
              Schema.Struct({ items: Schema.Array(item), next: Schema.Option(Schema.String) }),
              data,
            ),
          ),
        ),
    };
    const connector = yield* DeelConnector.make({ lookbackDays: 90 }).pipe(
      Effect.provideService(DeelClient.DeelClient, client),
    );
    const resource = (name: string) => connector.resources.find((item) => item.name === name);
    const names = connector.resources.map(({ name }) => name);
    return { resource, names, calls: Ref.get(calls) };
  });

/** Answers each path from `routes`, and every other path with no rows. */
export const byPath = (routes: Readonly<Record<string, unknown>>) => (call: Call) =>
  routes[call.path] ?? [];
