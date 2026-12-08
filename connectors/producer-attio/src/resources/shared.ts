import { type ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref } from "effect";
import { createHash } from "node:crypto";

export const often = Duration.minutes(10);
export const hourly = Duration.hours(1);
export const daily = Duration.days(1);

// Calls once per parent, such as an object. The client's rate limiter keeps
// the pace, this only overlaps the waits.
const perParent = { concurrency: 4 } as const;

export const readEach = <P, A>(
  parents: Effect.Effect<ReadonlyArray<P>, ConnectorError>,
  read: (parent: P) => Effect.Effect<ReadonlyArray<A>, ConnectorError>,
) =>
  parents.pipe(
    Effect.flatMap((all) => Effect.forEach(all, read, perParent)),
    Effect.map((all) => all.flat()),
  );

export const readFirst = <P>(
  parents: Effect.Effect<ReadonlyArray<P>, ConnectorError>,
  read: (parent: P) => Effect.Effect<unknown, ConnectorError>,
) => parents.pipe(Effect.flatMap((all) => (all.length > 0 ? read(all[0]) : Effect.void)));

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(JSON.stringify(rows, (_, value) => (value instanceof Map ? [...value] : value)))
    .digest("hex");

/**
 * Attio has no update time, so each table is read in full on an interval. All
 * rows of one read share `readAt`. A list that didn't change since the last
 * read sends nothing, so the rows keep their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Duration,
  check: Effect.Effect<unknown, ConnectorError> = read,
) {
  // In memory, so a restart sends the rows again.
  const sent = yield* Ref.make(Option.none<string>());
  return {
    check: Effect.asVoid(check),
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
