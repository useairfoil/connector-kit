import { type ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { Array, DateTime, Duration, Effect, Option, Ref, Schema } from "effect";
import { createHash } from "node:crypto";

import { allPages } from "../client/client";

export const changesInterval = Duration.minutes(30);
export const hourly = Duration.hours(1);
export const daily = Duration.days(1);
export const weekly = Duration.weeks(1);
// Our clock and Xero's can differ a little, so each read starts a bit early.
const overlap = Duration.minutes(1);

export type ListRequest = { readonly page?: number; readonly modifiedSince?: Date };

export type List<A> = {
  readonly read: (request: ListRequest) => Effect.Effect<ReadonlyArray<A>, ConnectorError>;
  /** Rows per page. Leave out for lists Xero returns in one response. */
  readonly pageSize?: number;
  /** Set to `false` to skip the daily full read, when it costs too many calls. */
  readonly fullReadDaily?: boolean;
};

const readAll = <A>(list: List<A>, modifiedSince?: Date) =>
  list.pageSize === undefined
    ? list.read({ modifiedSince })
    : allPages(list.pageSize, (page) => list.read({ page, modifiedSince }));

const utcDay = (date: Date) => date.toISOString().slice(0, 10);

/** Sets `_af_deleted` on rows Xero marks `DELETED`. Xero can't restore them. */
export const markDeleted = <A extends { readonly Status?: string | null }>(item: A) =>
  item.Status === "DELETED" ? { ...item, _af_deleted: true } : item;

export const withStatus = <A extends { readonly Status?: string | null }>(
  item: A,
  readAt: Date,
) => ({
  ...markDeleted(item),
  readAt,
});

export const withReadAt = <A>(item: A, readAt: Date) => ({ ...item, readAt });

/**
 * Lists with `If-Modified-Since`. Backfill reads every page. Changes read what
 * changed since the last run, every 30 minutes. The first run of each UTC day
 * reads everything, because some edits (due dates, contact balances, line
 * account codes) don't move `UpdatedDateUTC`. Every row gets `readAt` as its
 * version, so those re-read rows win.
 */
export const modified = <A, Row extends object>(
  list: List<A>,
  toRow: (item: A, readAt: Date) => Row,
) => ({
  check: list.read(list.pageSize === undefined ? {} : { page: 1 }).pipe(Effect.asVoid),
  backfill: Fetch.page({
    pageCursor: Cursor.number(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor }) =>
      Effect.gen(function* () {
        const page = typeof pageCursor === "number" ? pageCursor : 1;
        const readAt = yield* DateTime.nowAsDate;
        const items = yield* list.read(list.pageSize === undefined ? {} : { page });
        return {
          rows: items.map((item) => toRow(item, readAt)),
          nextPageCursor: page + 1,
          hasMore: list.pageSize !== undefined && items.length >= list.pageSize,
        };
      }),
  }),
  changes: Fetch.changes({
    cursor: Cursor.isoDateTime(),
    interval: changesInterval,
    // The first cursor is the backfill cutoff.
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const readAt = yield* DateTime.nowAsDate;
        const since = new Date(String(cursor));
        const items = yield* readAll(
          list,
          list.fullReadDaily === false || utcDay(since) === utcDay(readAt)
            ? new Date(since.getTime() - Duration.toMillis(overlap))
            : undefined,
        );
        return { rows: items.map((item) => toRow(item, readAt)), cursor: readAt.toISOString() };
      }),
  }),
});

/** A webhook only names the records. Each one is read again, so the row is whole. */
export const reread = <A, Row extends object>(
  byIds: (ids: ReadonlyArray<string>) => Effect.Effect<ReadonlyArray<A>, ConnectorError>,
  toRow: (item: A, readAt: Date) => Row,
) => ({
  schema: Schema.Array(Schema.String),
  handler: ({ payload }: { readonly payload: ReadonlyArray<string> }) =>
    Effect.gen(function* () {
      const readAt = yield* DateTime.nowAsDate;
      const items = yield* byIds(Array.dedupe(payload));
      return items.map((item) => toRow(item, readAt));
    }),
});

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256").update(JSON.stringify(rows)).digest("hex");

/**
 * Lists without a reliable modified filter are read in full on an interval.
 * All rows of one read share `readAt`. A list that didn't change since the
 * last read sends nothing, so its rows keep their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Duration = daily,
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
