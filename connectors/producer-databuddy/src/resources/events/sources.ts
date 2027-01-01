import { ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Schema } from "effect";

import type { DatabuddyClientService } from "../../client/client";
import type { DatabuddyConfig } from "../../manifest";
import type { EventRow, EventSpec } from "./spec";

import { firstTime, PositionSchema, readPage, type Window } from "./read";

const changesInterval = Duration.minutes(5);
// One query reads at most a day, so it stays under Databuddy's 20 second limit.
const windowMillis = Duration.toMillis(Duration.days(1));

type EventConfig = Pick<DatabuddyConfig, "startDate" | "lookbackHours">;

const cursorError = (cause: Schema.SchemaError) =>
  new ConnectorError({ message: "Invalid Databuddy cursor", cause });

const StartDateSchema = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/)).pipe(
  Schema.decodeTo(Schema.DateTimeUtcFromString),
);

const startMillis = (config: EventConfig) =>
  Option.match(config.startDate, {
    onNone: () => Effect.succeed(0),
    onSome: (startDate) =>
      Schema.decodeUnknownEffect(StartDateSchema)(startDate).pipe(
        Effect.mapError(
          (cause) =>
            new ConnectorError({ message: "DATABUDDY_START_DATE must be YYYY-MM-DD", cause }),
        ),
        Effect.map(DateTime.toEpochMillis),
      ),
  });

const PageCursorSchema = Schema.fromJsonString(
  Schema.Struct({ start: Schema.Int, after: Schema.optional(PositionSchema) }),
);

/**
 * `through` is the end of the last window fully read. `pending` is set while
 * a window is split over several pages.
 */
const ChangesCursorSchema = Schema.Struct({
  through: Schema.Int,
  pending: Schema.optional(
    Schema.Struct({ start: Schema.Int, end: Schema.Int, after: PositionSchema }),
  ),
});

type ChangesCursor = Schema.Schema.Type<typeof ChangesCursorSchema>;

// The first cursor is the backfill cutoff, a plain ISO time.
const ChangesCursorCodec = Schema.Union([
  Schema.fromJsonString(ChangesCursorSchema),
  Schema.DateTimeUtcFromString,
]);

export const eventCheck = <Row extends EventRow>(
  client: DatabuddyClientService,
  spec: EventSpec<Row>,
) =>
  Effect.gen(function* () {
    const now = DateTime.toEpochMillis(yield* DateTime.now);
    yield* readPage(client, spec, { start: now - windowMillis, end: now }, 1);
  });

export const eventBackfill = <Row extends EventRow>(
  client: DatabuddyClientService,
  config: EventConfig,
  spec: EventSpec<Row>,
) =>
  Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      Effect.gen(function* () {
        const end = DateTime.toEpochMillis(
          yield* Schema.decodeUnknownEffect(Schema.DateTimeUtcFromString)(String(cutoff)).pipe(
            Effect.mapError(cursorError),
          ),
        );
        const at =
          pageCursor === undefined
            ? yield* firstTime(client, spec, { start: yield* startMillis(config), end }).pipe(
                Effect.map(Option.map((start) => ({ start }))),
              )
            : Option.some(
                yield* Schema.decodeUnknownEffect(PageCursorSchema)(String(pageCursor)).pipe(
                  Effect.mapError(cursorError),
                ),
              );
        if (Option.isNone(at)) return { rows: [], hasMore: false };

        const window: Window = { ...at.value, end: Math.min(at.value.start + windowMillis, end) };
        const page = yield* readPage(client, spec, window);
        const next = Option.match(page.next, {
          onSome: (after) => Option.some({ start: window.start, after }),
          onNone: () => (window.end < end ? Option.some({ start: window.end }) : Option.none()),
        });
        if (Option.isNone(next)) return { rows: page.rows, hasMore: false };
        return {
          rows: page.rows,
          hasMore: true,
          nextPageCursor: yield* Schema.encodeEffect(PageCursorSchema)(next.value).pipe(
            Effect.mapError(cursorError),
          ),
        };
      }),
  });

/**
 * Reads from `lookbackHours` before the last run on every run, since events
 * can arrive late. Rows read again have the same key and version.
 */
export const eventChanges = <Row extends EventRow>(
  client: DatabuddyClientService,
  config: EventConfig,
  spec: EventSpec<Row>,
) =>
  Fetch.changes({
    cursor: Cursor.string(),
    interval: changesInterval,
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const decoded = yield* Schema.decodeUnknownEffect(ChangesCursorCodec)(String(cursor)).pipe(
          Effect.mapError(cursorError),
        );
        const state: ChangesCursor = DateTime.isDateTime(decoded)
          ? { through: DateTime.toEpochMillis(decoded) }
          : decoded;
        const now = DateTime.toEpochMillis(yield* DateTime.now);
        const window: Window = state.pending ?? {
          start: state.through - Duration.toMillis(Duration.hours(config.lookbackHours)),
          end: Math.min(state.through + windowMillis, now),
        };

        const page = yield* readPage(client, spec, window);
        const next: ChangesCursor = Option.match(page.next, {
          onSome: (after) => ({
            through: state.through,
            pending: { start: window.start, end: window.end, after },
          }),
          onNone: () => ({ through: window.end }),
        });
        return {
          rows: page.rows,
          cursor: yield* Schema.encodeEffect(Schema.fromJsonString(ChangesCursorSchema))(next).pipe(
            Effect.mapError(cursorError),
          ),
          // After downtime, read the next day right away.
          hasMore: Option.isSome(page.next) || window.end < now,
        };
      }),
  });
