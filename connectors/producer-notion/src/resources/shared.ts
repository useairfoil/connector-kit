import { type ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref } from "effect";
import { createHash } from "node:crypto";

import { WebhookTargetSchema } from "../webhook/target";

export const changesInterval = Duration.minutes(5);
export const hourly = Duration.hours(1);
export const daily = Duration.days(1);
// Notion allows about 3 calls a second, so more at once only waits.
export const concurrency = 3;

const hash = (value: unknown) =>
  createHash("sha256")
    .update(JSON.stringify(value, (_, item) => (item instanceof Map ? [...item] : item)))
    .digest("hex");

/**
 * Lists without a change filter are read in full. All rows of one read share
 * `readAt`. A list that didn't change since the last read sends nothing, so
 * the rows keep their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  options: {
    readonly interval: Duration.Input;
    readonly check?: Effect.Effect<unknown, ConnectorError>;
  },
) {
  const sent = yield* Ref.make(Option.none<string>());
  // Saved before the rows are ingested. A failed ingest parks the resource
  // until restart, which clears this, so no change is lost.
  const readChanged = (always: boolean) =>
    Effect.gen(function* () {
      const rows = yield* read;
      const readAt = yield* DateTime.nowAsDate;
      const next = hash(rows);
      const previous = yield* Ref.getAndSet(sent, Option.some(next));
      return !always && Option.contains(previous, next)
        ? []
        : rows.map((row) => ({ ...row, readAt }));
    });
  return {
    check: Effect.asVoid(options.check ?? read),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: options.interval,
      fetch: () => Effect.all({ rows: readChanged(false), cursor: Cursor.nowIsoDateTime }),
    }),
    // A webhook says something in the list changed. Read all of it, so every
    // row still shares one `readAt`.
    webhook: { schema: WebhookTargetSchema, handler: () => readChanged(true) },
  };
});

/** A snapshot of the rows under each parent. The check reads only the first parent. */
export const perParentSnapshot = <Parent, Row extends object>(
  parents: Effect.Effect<ReadonlyArray<Parent>, ConnectorError>,
  read: (parent: Parent) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Input,
) =>
  snapshot(
    parents.pipe(
      Effect.flatMap((items) => Effect.forEach(items, read, { concurrency })),
      Effect.map((rows) => rows.flat()),
    ),
    {
      interval,
      check: parents.pipe(
        Effect.flatMap(([first]) => (first === undefined ? Effect.void : read(first))),
      ),
    },
  );
