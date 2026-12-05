import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Ref, Schema } from "effect";

import type { CalcomClientService, ListRequest, Request } from "../src/client/client";

import { CalcomClient, CalcomConnector } from "../src/index";

export type Call = {
  readonly method: "one" | "list" | "page";
  readonly path: string;
  readonly request: Request | ListRequest;
};

/** Marks a list the key's user can't read. */
export const forbidden = Symbol("forbidden");

/**
 * A client that answers each call from `respond`: a `data` value for `one`
 * and `list`, or `{ items, nextCursor }` for `page`. It decodes them with the
 * resource's schema, like the real client.
 */
export const makeConnector = (
  respond: (call: Call) => unknown,
  scope: "user" | "organization" = "user",
) =>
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
    const client: CalcomClientService = {
      one: (item, path, request = {}) =>
        answer({ method: "one", path, request }).pipe(Effect.flatMap((data) => decode(item, data))),
      list: (item, path, request = {}) =>
        answer({ method: "list", path, request }).pipe(
          Effect.flatMap((data) => decode(Schema.Array(item), data)),
        ),
      listIfAllowed: (item, path, request = {}) =>
        answer({ method: "list", path, request }).pipe(
          Effect.flatMap((data) =>
            data === forbidden
              ? Effect.succeedNone
              : decode(Schema.Array(item), data).pipe(Effect.map(Option.some)),
          ),
        ),
      page: (item, path, request) =>
        answer({ method: "page", path, request }).pipe(
          Effect.flatMap((data) =>
            decode(
              Schema.Struct({
                items: Schema.Array(item),
                nextCursor: Schema.Option(Schema.String),
              }),
              data,
            ),
          ),
        ),
    };
    const connector = yield* CalcomConnector.make({ scope }).pipe(
      Effect.provideService(CalcomClient.CalcomClient, client),
    );
    const resource = (name: string) => connector.resources.find((item) => item.name === name);
    return { resource, calls: Ref.get(calls) };
  });
