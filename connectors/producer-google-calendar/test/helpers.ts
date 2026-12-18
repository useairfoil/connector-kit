import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Ref, Schema } from "effect";

import type { GoogleCalendarClientService, Page, Params } from "../src/client/client";

import { GoogleCalendarClient, GoogleCalendarConnector } from "../src/index";

export type Call = { readonly path: string; readonly params: Params };

/** Answers a sync read with 410. */
export const expired = Symbol("expired");

/**
 * A client that answers each call from `respond`, decoded with the resource's
 * schema like the real client. Lists answer `{ items, nextPageToken?,
 * nextSyncToken? }`.
 */
export const makeConnector = (respond: (call: Call) => unknown, calendarIds?: string) =>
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
    const pageOf = <A>(item: Schema.Decoder<A>) =>
      Schema.Struct({
        items: Schema.Array(item),
        nextPageToken: Schema.optional(Schema.String),
        nextSyncToken: Schema.optional(Schema.String),
      });
    const list = <A>(
      item: Schema.Decoder<A>,
      path: string,
      params: Params,
    ): Effect.Effect<Page<A>, ConnectorError | GoogleCalendarClient.SyncTokenExpired> =>
      answer({ path, params }).pipe(
        Effect.flatMap(
          (data): Effect.Effect<Page<A>, ConnectorError | GoogleCalendarClient.SyncTokenExpired> =>
            data === expired
              ? Effect.fail(new GoogleCalendarClient.SyncTokenExpired())
              : decode(pageOf(item), data),
        ),
      );
    const client: GoogleCalendarClientService = {
      page: list,
      sync: (item, path, params) =>
        answer({ path, params }).pipe(Effect.flatMap((data) => decode(pageOf(item), data))),
      get: (schema, path, params = {}) =>
        answer({ path, params }).pipe(Effect.flatMap((data) => decode(schema, data))),
    };
    const connector = yield* GoogleCalendarConnector.make({
      calendarIds: calendarIds === undefined ? Option.none() : Option.some(calendarIds),
    }).pipe(Effect.provideService(GoogleCalendarClient.GoogleCalendarClient, client));
    return {
      connector,
      resource: (name: string) => connector.resources.find((resource) => resource.name === name),
      calls: Ref.get(calls),
    };
  });
