import { ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema } from "effect";
import { createHash } from "node:crypto";

export const hourly = Duration.hours(1);
export const daily = Duration.days(1);

export const DAY = Duration.toMillis(daily);

export const isoDay = (millis: number) => new Date(millis).toISOString().slice(0, 10);

export const firstDay = (startDate: Option.Option<string>, now: number) =>
  Option.getOrElse(startDate, () => isoDay(now - 365 * DAY));

/**
 * The first cursor is the engine's ISO start time. Later cursors are the
 * JSON state.
 */
export const decodeCursor = <S extends Schema.Codec<unknown>>(schema: S) => {
  const codec = Schema.Union([Schema.fromJsonString(schema), Schema.DateTimeUtcFromString]);
  return (cursor: string | number | Date) =>
    Schema.decodeUnknownEffect(codec)(String(cursor)).pipe(
      Effect.map((value) => (DateTime.isDateTime(value) ? Option.none() : Option.some(value))),
      Effect.mapError(
        (cause) => new ConnectorError({ message: `Invalid cursor: ${String(cursor)}`, cause }),
      ),
    );
};

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(JSON.stringify(rows, (_, value) => (typeof value === "bigint" ? `${value}` : value)))
    .digest("hex");

/**
 * Small lists are read in full. All rows of one read share `readAt`. A list
 * that didn't change since the last read sends nothing, so the rows keep
 * their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Duration,
) {
  const sent = yield* Ref.make(Option.none<string>());
  return {
    check: read.pipe(Effect.asVoid),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval,
      fetch: () =>
        Effect.gen(function* () {
          const rows = yield* read;

          const readAt = yield* DateTime.nowAsDate;
          const next = hash(rows);

          // Saved before the rows are ingested. A failed ingest parks the
          // resource until restart, which clears this, so no change is lost.
          const previous = yield* Ref.getAndSet(sent, Option.some(next));

          return {
            rows: Option.contains(previous, next) ? [] : rows.map((row) => ({ ...row, readAt })),
            cursor: yield* Cursor.nowIsoDateTime,
          };
        }),
    }),
  };
});
