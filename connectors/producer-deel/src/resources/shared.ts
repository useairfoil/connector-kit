import { type ConnectorError, Cursor, type CursorTypes, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, type Schema } from "effect";
import { createHash } from "node:crypto";

import type { DeelClientService, ListRequest, Paging, Params } from "../client/client";

const hourly = Duration.hours(1);
export const daily = Duration.days(1);
const changesInterval = Duration.minutes(5);
// A row can commit after a later one was read, with an older update time, so
// each read starts a bit early.
const changesOverlap = Duration.minutes(5);
// Reads one call per parent, such as a contract. The client's rate limiter
// keeps the pace, this only overlaps the waits.
const perParent = { concurrency: 4 } as const;

export type ResourceContext = {
  readonly client: DeelClientService;
  readonly lookbackDays: number;
};

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(JSON.stringify(rows, (_, value) => (typeof value === "bigint" ? `${value}` : value)))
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
 * Lists without an update filter are read in full on an interval. All rows of
 * one read share `readAt`. A list that didn't change since the last read sends
 * nothing, so the rows keep their `readAt`.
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
 * Reads all rows under each parent, such as each contract. The check reads only
 * the first parent, since a full read can take many minutes.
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

/** A daily snapshot of rows read per parent. */
export const perParentSnapshot = <Row extends object>(
  source: ReturnType<typeof perParentRows<unknown, Row>>,
) => snapshot(source.rows, daily, source.check);

export type ListSource<A> = {
  readonly client: DeelClientService;
  readonly item: Schema.Decoder<A>;
  readonly path: string;
  readonly request: ListRequest & { readonly paging: Paging };
};

const pageOf = <A>(source: ListSource<A>, params: Params, pageCursor: unknown) =>
  source.client.page(source.item, source.path, {
    ...source.request,
    params: { ...source.request.params, ...params },
    from: Option.fromNullishOr(typeof pageCursor === "string" ? pageCursor : undefined),
  });

const allOf = <A>(source: ListSource<A>, params: Params) =>
  source.client.list(source.item, source.path, {
    ...source.request,
    params: { ...source.request.params, ...params },
  });

/**
 * Lists whose records change after they're made, with no update time, such as
 * an invoice that gets paid. Backfill reads everything up to the cutoff. Changes
 * read the last `lookbackDays` again each hour, and send them when they changed.
 * `range` turns dates into the list's filter params.
 */
export const window = Effect.fnUntraced(function* <A extends object>(
  source: ListSource<A>,
  lookbackDays: number,
  range: (from: Option.Option<Date>, to: Date) => Params,
) {
  const changed = yield* makeChanged();
  return {
    check: pageOf(source, {}, undefined).pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const readTime = yield* DateTime.nowAsDate;
          const { items, next } = yield* pageOf(
            source,
            range(Option.none(), new Date(String(cutoff))),
            pageCursor,
          );
          return {
            rows: items.map((item) => ({ ...item, readTime })),
            nextPageCursor: Option.getOrUndefined(next),
            hasMore: Option.isSome(next),
          };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: () =>
        Effect.gen(function* () {
          const now = yield* DateTime.now;
          const from = DateTime.toDateUtc(DateTime.subtract(now, { days: lookbackDays }));
          const tomorrow = DateTime.toDateUtc(DateTime.add(now, { days: 1 }));
          const items = yield* allOf(source, range(Option.some(from), tomorrow));
          const send = yield* changed(items);
          const readTime = DateTime.toDateUtc(now);
          return {
            rows: send ? items.map((item) => ({ ...item, readTime })) : [],
            cursor: DateTime.formatIso(now),
          };
        }),
    }),
  };
});

/**
 * Lists that filter by update time. Backfill reads what was updated before the
 * cutoff, changes read from a bit before the cursor. `range` turns the times
 * into the list's filter params.
 */
export const incremental = <A extends object>(
  source: ListSource<A>,
  range: (from: Option.Option<string>, to: Option.Option<string>) => Params,
) => ({
  check: pageOf(source, {}, undefined).pipe(Effect.asVoid),
  backfill: Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      pageOf(source, range(Option.none(), Option.some(String(cutoff))), pageCursor).pipe(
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
    // The first cursor is the backfill cutoff.
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const now = yield* Cursor.nowIsoDateTime;
        const rows = yield* allOf(source, range(Option.some(since(cursor)), Option.none()));
        return { rows, cursor: now };
      }),
  }),
});

const since = (cursor: CursorTypes.Value) =>
  DateTime.formatIso(
    DateTime.subtractDuration(DateTime.makeUnsafe(String(cursor)), changesOverlap),
  );

/** `YYYY-MM-DD`, for lists that filter by day. */
export const day = (date: Date) => date.toISOString().slice(0, 10);

/** The `date_from` and `date_to` filters. */
export const dateRange = (from: Option.Option<Date>, to: Date): Params => ({
  ...Option.match(from, { onNone: () => ({}), onSome: (at) => ({ date_from: day(at) }) }),
  date_to: day(to),
});
