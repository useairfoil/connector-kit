import { type ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema, Stream } from "effect";
import { createHash } from "node:crypto";

import type { Params, RipplingClientService } from "../client/client";

export const hourly = Duration.hours(1);
export const daily = Duration.days(1);
const changesInterval = Duration.minutes(5);
// A row can commit after a later one was read, with an older update time, so
// each read starts a bit early.
const changesOverlap = Duration.minutes(5);
// Reads one call per parent, such as a supergroup. The client's rate limiter
// keeps the pace, this only overlaps the waits.
const perParent = { concurrency: 4 } as const;

export const IdOnly = Schema.Struct({ id: Schema.String });

export type ResourceContext = {
  readonly client: RipplingClientService;
};

// Maps, such as custom object `values`, would stringify as `{}`.
const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(JSON.stringify(rows, (_, value) => (value instanceof Map ? [...value] : value)))
    .digest("hex");

/** Sends nothing when the rows match the last read. Kept in memory, so a restart sends them again. */
const makeChanged = Effect.fnUntraced(function* () {
  const sent = yield* Ref.make(Option.none<string>());
  return (rows: ReadonlyArray<object>) => {
    const next = hash(rows);
    return Ref.getAndSet(sent, Option.some(next)).pipe(
      Effect.map((previous) => !Option.contains(previous, next)),
    );
  };
});

/**
 * Lists that are read in full on an interval. All rows of one read share
 * `readAt`. A list that didn't change since the last read sends nothing, so the
 * rows keep their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Duration = hourly,
  check: Effect.Effect<unknown, ConnectorError> = read,
) {
  const changed = yield* makeChanged();
  return {
    check: Effect.asVoid(check),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval,
      fetch: () =>
        Effect.gen(function* () {
          const rows = yield* read;
          const readAt = yield* DateTime.nowAsDate;
          // Saved before the rows are ingested. A failed ingest parks the
          // resource until restart, which clears this, so no change is lost.
          const send = yield* changed(rows);
          return {
            rows: send ? rows.map((row) => ({ ...row, readAt })) : [],
            cursor: yield* Cursor.nowIsoDateTime,
          };
        }),
    }),
  };
});

/**
 * Reads all rows under each parent. The check reads only the first parent,
 * since a full read can take many minutes.
 */
export const perParentRows = <Parent, Row>(
  parents: Effect.Effect<ReadonlyArray<Parent>, ConnectorError>,
  read: (parent: Parent) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) => ({
  rows: parents.pipe(
    Effect.flatMap((all) => Effect.forEach(all, read, perParent)),
    Effect.map((lists) => lists.flat()),
  ),
  check: parents.pipe(Effect.flatMap((all) => (all.length > 0 ? read(all[0]) : Effect.void))),
});

/**
 * Lists that sort by update time. Backfill reads everything in `id` order.
 * Changes read newest first and stop at the first row older than the last read,
 * so an edit during the read repeats a row instead of skipping one. The first
 * changes cursor is the backfill cutoff.
 */
export const sorted = <A extends { readonly updated_at: Date }>(
  { client }: ResourceContext,
  item: Schema.Decoder<A>,
  path: string,
  params: Params = {},
) => ({
  check: client.page(item, path, { ...params, limit: "1" }, Option.none()).pipe(Effect.asVoid),
  backfill: Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor }) =>
      client
        .page(
          item,
          path,
          { ...params, order_by: "id" },
          Option.fromNullishOr(typeof pageCursor === "string" ? pageCursor : undefined),
        )
        .pipe(
          Effect.map(({ items, next }) => ({
            rows: items,
            nextPageCursor: Option.getOrUndefined(next),
            hasMore: Option.isSome(next),
          })),
        ),
  }),
  changes: Fetch.changes({
    cursor: Cursor.isoDateTime(),
    interval: changesInterval,
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const now = yield* Cursor.nowIsoDateTime;
        const since = DateTime.toDateUtc(
          DateTime.subtractDuration(DateTime.makeUnsafe(String(cursor)), changesOverlap),
        );
        const rows = yield* Stream.paginate(Option.none<string>(), (from) =>
          client.page(item, path, { ...params, order_by: "updated_at desc" }, from).pipe(
            Effect.map(({ items, next }) => {
              const recent = items.filter((row) => row.updated_at >= since);
              const more = recent.length === items.length ? next : Option.none();
              return [recent, Option.map(more, Option.some)] as const;
            }),
          ),
        ).pipe(Stream.runCollect);
        return { rows, cursor: now };
      }),
  }),
});
