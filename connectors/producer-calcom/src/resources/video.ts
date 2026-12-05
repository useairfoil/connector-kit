import {
  type ConnectorError,
  Cursor,
  type CursorTypes,
  Fetch,
  Resource,
} from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Schema } from "effect";

import {
  BookingReferenceFields,
  BookingReferenceSchema,
  VideoRecordingFields,
  VideoRecordingSchema,
  VideoSessionFields,
  VideoSessionSchema,
} from "../schemas/video";
import { type Booking, bookingReader, createdBefore, updatedSince } from "./bookings";
import { changesInterval, hourly, type ResourceContext } from "./shared";

const BookingReferenceApiSchema = Schema.Struct(BookingReferenceFields);
const VideoSessionApiSchema = Schema.Struct(VideoSessionFields);
const VideoRecordingApiSchema = Schema.Struct(VideoRecordingFields);

const version = "2026-02-25";
// The sessions endpoint allows 60 requests a minute.
const sessionsPerMinute = 60;
// Sessions and recordings show up after a meeting. A meeting is read again on
// every hourly run until it started this long ago, which also gives a
// recording time to finish.
const videoLookback = Duration.hours(6);

/** Cal Video bookings meet at `<app>/video/<booking uid>`. */
const isCalVideo = (booking: Booking) =>
  booking.status === "accepted" && (booking.location ?? "").endsWith(`/video/${booking.uid}`);

/** Reads each booking's list, and adds its `bookingUid` and `readAt`. */
const readEach = <A extends object>(
  bookings: ReadonlyArray<Booking>,
  read: (uid: string) => Effect.Effect<ReadonlyArray<A>, ConnectorError>,
) =>
  Effect.gen(function* () {
    const readAt = yield* DateTime.nowAsDate;
    const lists = yield* Effect.forEach(bookings, (booking) =>
      read(booking.uid).pipe(
        Effect.map((rows) => rows.map((row) => ({ ...row, bookingUid: booking.uid, readAt }))),
      ),
    );
    return lists.flat();
  });

/** Bookings that started in the lookback before the cursor and have ended. */
const endedSince = (cursor: CursorTypes.Value, now: DateTime.Utc) => ({
  afterStart: DateTime.formatIso(
    DateTime.subtractDuration(DateTime.makeUnsafe(String(cursor)), videoLookback),
  ),
  beforeEnd: DateTime.formatIso(now),
});

/** Read again for each booking made or changed, since a reschedule makes new ones. */
export const makeBookingReferences = (context: ResourceContext) => {
  const { page, all } = bookingReader(context);
  const references = (uid: string) =>
    context.client.list(BookingReferenceApiSchema, `/v2/bookings/${uid}/references`, { version });

  return Resource.entity({
    name: "booking_references",
    rowSchema: BookingReferenceSchema,
    version: "readAt",
    check: page({ limit: 1 }, Option.none()).pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const { items, nextCursor } = yield* page(
            createdBefore(cutoff),
            Option.fromNullishOr(typeof pageCursor === "string" ? pageCursor : undefined),
          );
          return {
            rows: yield* readEach(items, references),
            nextPageCursor: Option.getOrUndefined(nextCursor),
            hasMore: Option.isSome(nextCursor),
          };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* Cursor.nowIsoDateTime;
          const bookings = yield* all(updatedSince(cursor));
          return { rows: yield* readEach(bookings, references), cursor: now };
        }),
    }),
  });
};

/** Who joined each Cal Video meeting, and when. */
export const makeVideoSessions = (context: ResourceContext) => {
  const { page, all } = bookingReader(context);
  const sessions = (uid: string) =>
    context.client.list(VideoSessionApiSchema, `/v2/bookings/${uid}/conferencing-sessions`, {
      version,
      perMinute: sessionsPerMinute,
    });

  return Resource.entity({
    name: "video_sessions",
    rowSchema: VideoSessionSchema,
    version: "readAt",
    check: page({ limit: 1 }, Option.none()).pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const { items, nextCursor } = yield* page(
            createdBefore(cutoff),
            Option.fromNullishOr(typeof pageCursor === "string" ? pageCursor : undefined),
          );
          const now = yield* DateTime.nowAsDate;
          const ended = items.filter((booking) => isCalVideo(booking) && booking.end <= now);
          return {
            rows: yield* readEach(ended, sessions),
            nextPageCursor: Option.getOrUndefined(nextCursor),
            hasMore: Option.isSome(nextCursor),
          };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* DateTime.now;
          const bookings = yield* all(endedSince(cursor, now));
          return {
            rows: yield* readEach(bookings.filter(isCalVideo), sessions),
            cursor: DateTime.formatIso(now),
          };
        }),
    }),
  });
};

/** Recordings of Cal Video meetings, without their download links. */
export const makeVideoRecordings = (context: ResourceContext) => {
  const { page, all } = bookingReader(context);
  const recordings = (uid: string) =>
    context.client.list(VideoRecordingApiSchema, `/v2/bookings/${uid}/recordings`, { version });

  return Resource.entity({
    name: "video_recordings",
    rowSchema: VideoRecordingSchema,
    version: "readAt",
    check: page({ limit: 1 }, Option.none()).pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const { items, nextCursor } = yield* page(
            createdBefore(cutoff),
            Option.fromNullishOr(typeof pageCursor === "string" ? pageCursor : undefined),
          );
          const now = yield* DateTime.nowAsDate;
          const ended = items.filter((booking) => isCalVideo(booking) && booking.end <= now);
          return {
            rows: yield* readEach(ended, recordings),
            nextPageCursor: Option.getOrUndefined(nextCursor),
            hasMore: Option.isSome(nextCursor),
          };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* DateTime.now;
          const bookings = yield* all(endedSince(cursor, now));
          return {
            rows: yield* readEach(bookings.filter(isCalVideo), recordings),
            cursor: DateTime.formatIso(now),
          };
        }),
    }),
  });
};
