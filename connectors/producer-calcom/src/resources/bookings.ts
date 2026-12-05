import { Cursor, type CursorTypes, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option, Schema } from "effect";

import type { Params } from "../client/client";

import { BookingFields, BookingSchema } from "../schemas/bookings";
import { apiVersion, changesInterval, changesOverlap, type ResourceContext } from "./shared";

const BookingApiSchema = Schema.Struct(BookingFields);

export type Booking = Schema.Schema.Type<typeof BookingApiSchema>;

const toRow = (booking: Booking) => ({
  ...booking,
  version: booking.updatedAt ?? booking.createdAt,
});

const pageSize = 100;

/**
 * Reads bookings, for this table and the tables read per booking. No `status`
 * filter, so every status comes back. Organization scope reads every member's
 * bookings, with the same shape and filters.
 */
export const bookingReader = ({ client, scope, orgPath }: ResourceContext) => {
  const path = scope === "organization" ? orgPath("/bookings") : Effect.succeed("/v2/bookings");
  return {
    page: (params: Params, cursor: Option.Option<string>) =>
      path.pipe(
        Effect.flatMap((path) =>
          client.page(BookingApiSchema, path, {
            version: apiVersion.bookings,
            params,
            cursor,
          }),
        ),
      ),
    all: (params: Params) =>
      path.pipe(
        Effect.flatMap((path) =>
          client.list(BookingApiSchema, path, {
            version: apiVersion.bookings,
            params,
            paging: { kind: "cursor", size: pageSize },
          }),
        ),
      ),
  };
};

/** Backfill params: bookings made before the cutoff. */
export const createdBefore = (cutoff: CursorTypes.Value) => ({
  beforeCreatedAt: String(cutoff),
  limit: pageSize,
});

/** Changes params: bookings updated since a bit before the cursor. */
export const updatedSince = (cursor: CursorTypes.Value) => ({
  afterUpdatedAt: DateTime.formatIso(
    DateTime.subtractDuration(DateTime.makeUnsafe(String(cursor)), changesOverlap),
  ),
});

export const makeBookings = (context: ResourceContext) => {
  const { page, all } = bookingReader(context);

  return Resource.entity({
    name: "bookings",
    rowSchema: BookingSchema,
    version: "version",
    check: page({ limit: 1 }, Option.none()).pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        page(
          createdBefore(cutoff),
          Option.fromNullishOr(typeof pageCursor === "string" ? pageCursor : undefined),
        ).pipe(
          Effect.map(({ items, nextCursor }) => ({
            rows: items.map(toRow),
            nextPageCursor: Option.getOrUndefined(nextCursor),
            hasMore: Option.isSome(nextCursor),
          })),
        ),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      // The first cursor is the backfill cutoff.
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* Cursor.nowIsoDateTime;
          const bookings = yield* all(updatedSince(cursor));
          return { rows: bookings.map(toRow), cursor: now };
        }),
    }),
  });
};
