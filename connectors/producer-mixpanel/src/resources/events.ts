import { ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Schema } from "effect";

import type { MixpanelClientService } from "../client/client";
import type { MixpanelConfig } from "../manifest";

import { type ExportEvent, ExportEventSchema, EventSchema, type Event } from "../schemas/events";
import { text, toProperties } from "../schemas/shared";
import { decodeCursor, hourly } from "./shared";

const day = Duration.toMillis(Duration.days(1));
// Mixpanel keeps events for 2 years. Older projects keep 5 and can set a start date.
const retention = 730 * day;
// `/export` stops at this many events. A window that reaches it is split.
const exportLimit = 100_000;
const minWindow = Duration.toMillis(Duration.minutes(1));

const dayStart = (millis: number) => millis - (millis % day);
const utcDate = (millis: number) => new Date(millis).toISOString().slice(0, 10);
const utcTime = (millis: number) => new Date(millis).toISOString().slice(0, 19);

const toEvent = ({ event, properties }: ExportEvent): Event => ({
  id: `${properties.time}:${properties.$insert_id}:${event}`,
  event,
  time: new Date(properties.time),
  distinct_id: properties.distinct_id ?? null,
  insert_id: properties.$insert_id,
  processed_at: new Date(properties.mp_processing_time_ms),
  device_id: text(properties.$device_id),
  user_id: text(properties.$user_id),
  current_url: text(properties.$current_url),
  city: text(properties.$city),
  region: text(properties.$region),
  country_code: text(properties.mp_country_code),
  os: text(properties.$os),
  browser: text(properties.$browser),
  lib: text(properties.mp_lib),
  properties: toProperties(properties),
});

/** Where a read is. Without `end`, the window runs to the end of the UTC day. */
const PositionSchema = Schema.Struct({ start: Schema.Number, end: Schema.optional(Schema.Number) });
type Position = Schema.Schema.Type<typeof PositionSchema>;

/**
 * Reads one window. A whole day is one query. A window that hits the export
 * limit is dropped and its first half is read next. After a split, the next
 * window keeps the size that worked, so a busy day isn't split over and over.
 */
const step = (client: MixpanelClientService, position: Position) =>
  Effect.gen(function* () {
    const dayEnd = dayStart(position.start) + day;
    const end = position.end ?? dayEnd;
    const wholeDay = position.start === dayStart(position.start) && end === dayEnd;
    const events = yield* client.export(ExportEventSchema, {
      from_date: utcDate(position.start),
      to_date: utcDate(position.start),
      time_in_ms: true,
      limit: exportLimit,
      where: wholeDay
        ? undefined
        : `event["$time"] >= datetime("${utcTime(position.start)}") and event["$time"] < datetime("${utcTime(end)}")`,
    });
    if (events.length < exportLimit) {
      const next =
        position.end === undefined || end === dayEnd
          ? { start: end }
          : { start: end, end: Math.min(2 * end - position.start, dayEnd) };
      return { rows: events.map(toEvent), next };
    }
    if (end - position.start <= minWindow) {
      return yield* new ConnectorError({
        message: `Mixpanel has over ${exportLimit} events in one minute at ${utcTime(position.start)}`,
      });
    }
    return {
      rows: [],
      next: { start: position.start, end: position.start + Math.floor((end - position.start) / 2) },
    };
  });

const decodeTime = (value: string, message: string) =>
  Schema.decodeUnknownEffect(Schema.DateTimeUtcFromString)(value).pipe(
    Effect.map(DateTime.toEpochMillis),
    Effect.mapError((cause) => new ConnectorError({ message, cause })),
  );

const decodePosition = decodeCursor(PositionSchema);

const ChangesStateSchema = Schema.Struct({
  /** When the last pass started. The next pass starts on that day. */
  through: Schema.Number,
  /** When the last pass that read the lookback days started. */
  lookbackAt: Schema.Number,
  pass: Schema.optional(
    Schema.Struct({ position: PositionSchema, stop: Schema.Number, lookback: Schema.Boolean }),
  ),
});

type ChangesState = Schema.Schema.Type<typeof ChangesStateSchema>;

const decodeChanges = decodeCursor(ChangesStateSchema);

export const makeEvents = (
  client: MixpanelClientService,
  config: Pick<MixpanelConfig, "startDate" | "lookbackDays">,
) =>
  Resource.entity({
    name: "events",
    rowSchema: EventSchema,
    version: "processed_at",
    check: DateTime.now.pipe(
      Effect.flatMap((now) =>
        client.export(ExportEventSchema, {
          from_date: utcDate(DateTime.toEpochMillis(now)),
          to_date: utcDate(DateTime.toEpochMillis(now)),
          limit: 1,
        }),
      ),
      Effect.asVoid,
    ),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const stop = yield* decodeTime(String(cutoff), "Invalid backfill cutoff");
          const position =
            pageCursor === undefined ? Option.none() : yield* decodePosition(pageCursor);
          const first = Option.isSome(position)
            ? position.value
            : {
                start: Option.isSome(config.startDate)
                  ? yield* decodeTime(
                      `${config.startDate.value}T00:00:00Z`,
                      "MIXPANEL_START_DATE must be YYYY-MM-DD",
                    )
                  : dayStart(stop) - retention,
              };
          const { rows, next } = yield* step(client, first);
          return next.start > stop
            ? { rows, hasMore: false }
            : { rows, hasMore: true, nextPageCursor: JSON.stringify(next) };
        }),
    }),
    // Each hour reads again from the start of the last run's day. Once a day
    // it reads the lookback days, for events sent late.
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: hourly,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = DateTime.toEpochMillis(yield* DateTime.now);
          const saved = yield* decodeChanges(cursor);
          // The first cursor is the backfill cutoff.
          const state: ChangesState = Option.isSome(saved)
            ? saved.value
            : yield* decodeTime(String(cursor), "Invalid changes cursor").pipe(
                Effect.map((start) => ({ through: start, lookbackAt: start })),
              );
          const lookback = now - state.lookbackAt >= day;
          const pass = state.pass ?? {
            position: {
              start: lookback ? dayStart(now) - config.lookbackDays * day : dayStart(state.through),
            },
            stop: now,
            lookback,
          };
          const { rows, next } = yield* step(client, pass.position);
          const done = next.start > pass.stop;
          return {
            rows,
            cursor: JSON.stringify(
              done
                ? {
                    through: pass.stop,
                    lookbackAt: pass.lookback ? pass.stop : state.lookbackAt,
                  }
                : { ...state, pass: { ...pass, position: next } },
            ),
            hasMore: !done,
          };
        }),
    }),
  });
