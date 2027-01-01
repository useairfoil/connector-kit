import { ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Schema } from "effect";

import type { SearchConsoleClientService } from "../../client/client";
import type { SearchConsoleConfig } from "../../manifest";
import type { ReportSpec } from "./spec";

import { addDays, Day, lastDay, minDay } from "../days";
import { readPage } from "./read";

// Days become final 2-3 days late, so polling more often mostly reads the same numbers.
const changesInterval = Duration.hours(6);
// Search Console keeps about 16 months. Older days come back empty.
const historyMonths = 16;

type ReportConfig = Pick<SearchConsoleConfig, "siteUrl" | "startDate" | "lookbackDays">;

const startDay = (config: ReportConfig, end: string) => {
  const oldest = DateTime.formatIsoDateUtc(
    DateTime.add(DateTime.makeUnsafe(end), { months: -historyMonths }),
  );
  return Option.match(config.startDate, {
    onNone: () => Effect.succeed(oldest),
    onSome: (startDate) =>
      Schema.decodeUnknownEffect(Day)(startDate).pipe(
        Effect.mapError(
          (cause) => new ConnectorError({ message: "GSC_START_DATE must be YYYY-MM-DD", cause }),
        ),
        Effect.map((day) => (day < oldest ? oldest : day)),
      ),
  });
};

const cursorError = (cause: Schema.SchemaError) =>
  new ConnectorError({ message: "Invalid Search Console cursor", cause });

/** A day, the index of its search type in the spec, and the row to go on from. */
const PositionSchema = Schema.Struct({ day: Day, type: Schema.Int, startRow: Schema.Int });

type Position = Schema.Schema.Type<typeof PositionSchema>;

const PageCursorSchema = Schema.fromJsonString(PositionSchema);

/**
 * `through` is the last day fully read. `pending` is set while a run is split:
 * where to go on from, and the last day of that run.
 */
const ChangesCursorSchema = Schema.Struct({
  through: Day,
  pending: Schema.optional(Schema.Struct({ ...PositionSchema.fields, end: Day })),
});

type ChangesCursor = Schema.Schema.Type<typeof ChangesCursorSchema>;

// The first cursor is the backfill cutoff, a plain ISO time.
const ChangesCursorCodec = Schema.Union([
  Schema.fromJsonString(ChangesCursorSchema),
  Schema.DateTimeUtcFromString,
]);

const readAt = <Row extends object>(
  client: SearchConsoleClientService,
  config: ReportConfig,
  spec: ReportSpec<Row>,
  at: Position,
  end: string,
) =>
  Effect.gen(function* () {
    const type = spec.types[at.type];
    if (type === undefined) {
      return yield* Effect.fail(new ConnectorError({ message: "Invalid Search Console cursor" }));
    }
    const page = yield* readPage(client, config.siteUrl, spec, { ...at, type });
    const next: Position = Option.match(page.next, {
      onSome: (startRow) => ({ ...at, startRow }),
      onNone: () =>
        at.type + 1 < spec.types.length
          ? { day: at.day, type: at.type + 1, startRow: 0 }
          : { day: addDays(at.day, 1), type: 0, startRow: 0 },
    });
    return { rows: page.rows, next: next.day > end ? Option.none() : Option.some(next) };
  });

export const reportCheck = <Row extends object>(
  client: SearchConsoleClientService,
  config: ReportConfig,
  spec: ReportSpec<Row>,
) =>
  Effect.gen(function* () {
    const yesterday = lastDay(yield* DateTime.now);
    yield* startDay(config, yesterday);
    const type = spec.types[0] ?? "web";
    yield* readPage(client, config.siteUrl, spec, {
      day: yesterday,
      type,
      startRow: 0,
      rowLimit: 1,
    });
  });

export const reportBackfill = <Row extends object>(
  client: SearchConsoleClientService,
  config: ReportConfig,
  spec: ReportSpec<Row>,
) =>
  Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      Effect.gen(function* () {
        const cutoffTime = yield* Schema.decodeUnknownEffect(Schema.DateTimeUtcFromString)(
          String(cutoff),
        ).pipe(Effect.mapError(cursorError));
        const end = lastDay(cutoffTime);
        const at =
          pageCursor === undefined
            ? { day: yield* startDay(config, end), type: 0, startRow: 0 }
            : yield* Schema.decodeUnknownEffect(PageCursorSchema)(String(pageCursor)).pipe(
                Effect.mapError(cursorError),
              );
        if (at.day > end) return { rows: [], hasMore: false };

        const page = yield* readAt(client, config, spec, at, end);
        if (Option.isNone(page.next)) return { rows: page.rows, hasMore: false };
        return {
          rows: page.rows,
          hasMore: true,
          nextPageCursor: yield* Schema.encodeEffect(PageCursorSchema)(page.next.value).pipe(
            Effect.mapError(cursorError),
          ),
        };
      }),
  });

/**
 * Reads the last `lookbackDays` again on every run, since days only become
 * final a few days later. After downtime it also reads the days it missed.
 */
export const reportChanges = <Row extends object>(
  client: SearchConsoleClientService,
  config: ReportConfig,
  spec: ReportSpec<Row>,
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
          ? { through: lastDay(decoded) }
          : decoded;
        const yesterday = lastDay(yield* DateTime.now);
        const window = state.pending ?? {
          day: minDay(addDays(state.through, 1), addDays(yesterday, 1 - config.lookbackDays)),
          end: yesterday,
          type: 0,
          startRow: 0,
        };

        const page = yield* readAt(client, config, spec, window, window.end);
        const next: ChangesCursor = Option.match(page.next, {
          onSome: (at) => ({ through: state.through, pending: { ...at, end: window.end } }),
          onNone: () => ({ through: window.end }),
        });
        return {
          rows: page.rows,
          cursor: yield* Schema.encodeEffect(Schema.fromJsonString(ChangesCursorSchema))(next).pipe(
            Effect.mapError(cursorError),
          ),
          hasMore: Option.isSome(page.next),
        };
      }),
  });
