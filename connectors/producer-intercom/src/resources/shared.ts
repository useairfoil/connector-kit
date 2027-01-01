import { type ConnectorError, Cursor, type CursorTypes, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema, Stream } from "effect";
import { createHash } from "node:crypto";

import type { IntercomClientService, Params, Query } from "../client/client";

import { WebhookTargetSchema } from "../schemas/shared";

export const changesInterval = Duration.minutes(5);
export const hourly = Duration.hours(1);
export const daily = Duration.days(1);
export const concurrency = 10;
// Look back a little, so a record saved while a run reads isn't missed.
const lookBack = Duration.minutes(15);

export const hash = (value: unknown) =>
  createHash("sha256")
    .update(JSON.stringify(value, (_, item) => (item instanceof Map ? [...item] : item)))
    .digest("hex");

export const unixSeconds = (date: Date) => Math.floor(date.getTime() / 1000);

export const cursorDate = (cursor: CursorTypes.Value) =>
  DateTime.toDate(DateTime.makeUnsafe(String(cursor)));

export const lookBackFrom = (cursor: CursorTypes.Value) =>
  DateTime.toDate(DateTime.subtractDuration(DateTime.makeUnsafe(String(cursor)), lookBack));

const updatedBetween = (from: Date | undefined, to: Date | undefined): Query => ({
  operator: "AND",
  value: [
    ...(from === undefined
      ? []
      : [{ field: "updated_at", operator: ">", value: unixSeconds(from) }]),
    ...(to === undefined
      ? []
      : [{ field: "updated_at", operator: "<", value: unixSeconds(to) + 1 }]),
  ],
});

export type Search<A> = {
  readonly path: string;
  readonly key: string;
  readonly item: Schema.Decoder<A>;
  /**
   * Set for the company search. It compares `updated_at` by UTC day, so we
   * search whole days and keep the exact range here.
   */
  readonly updatedAt?: (item: A) => Date;
};

const dayStart = (date: Date) => DateTime.startOf(DateTime.fromDateUnsafe(date), "day");

/** The query for `(from, to]`, and a filter for searches that match by day. */
const between = <A>(search: Search<A>, from: Date | undefined, to: Date | undefined) => {
  const updatedAt = search.updatedAt;
  if (updatedAt === undefined) return { query: updatedBetween(from, to), keep: () => true };
  return {
    // By day, `>` matches from the next day and `<` before the day.
    query: updatedBetween(
      from && DateTime.toDate(DateTime.subtract(dayStart(from), { seconds: 1 })),
      to && DateTime.toDate(DateTime.add(dayStart(to), { days: 1 })),
    ),
    keep: (item: A) => {
      const seconds = unixSeconds(updatedAt(item));
      return (
        (from === undefined || seconds > unixSeconds(from)) &&
        (to === undefined || seconds <= unixSeconds(to))
      );
    },
  };
};

const searchPage = <A>(
  client: IntercomClientService,
  search: Search<A>,
  query: Query,
  startingAfter: Option.Option<string>,
) =>
  client.search(search.item, search.path, {
    key: search.key,
    query,
    sortBy: "updated_at",
    ...Option.match(startingAfter, {
      onNone: () => ({}),
      onSome: (value) => ({ startingAfter: value }),
    }),
  });

export const searchAll = <A>(client: IntercomClientService, search: Search<A>, query: Query) =>
  Stream.paginate(Option.none<string>(), (startingAfter) =>
    searchPage(client, search, query, startingAfter).pipe(
      Effect.map((page) => [page.items, Option.map(page.next, Option.some)] as const),
    ),
  ).pipe(Stream.runCollect);

export const changedSince = <A>(
  client: IntercomClientService,
  search: Search<A>,
  cursor: CursorTypes.Value,
) =>
  Effect.gen(function* () {
    const now = yield* DateTime.nowAsDate;
    const { query, keep } = between(search, lookBackFrom(cursor), undefined);
    const items = yield* searchAll(client, search, query);
    return { items: items.filter(keep), cursor: now.toISOString() };
  });

export const searchPages = <A, Row extends object>(
  client: IntercomClientService,
  search: Search<A>,
  rows: (items: ReadonlyArray<A>) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      Effect.gen(function* () {
        const { query, keep } = between(search, undefined, cursorDate(cutoff));
        const page = yield* searchPage(
          client,
          search,
          query,
          typeof pageCursor === "string" ? Option.some(pageCursor) : Option.none(),
        );
        return {
          rows: yield* rows(page.items.filter(keep)),
          hasMore: Option.isSome(page.next),
          ...Option.match(page.next, {
            onNone: () => ({}),
            onSome: (nextPageCursor) => ({ nextPageCursor }),
          }),
        };
      }),
  });

/**
 * Lists without a time filter are read in full every hour. All rows of one
 * read share `readAt`. A list that didn't change since the last read sends
 * nothing, so the rows keep their `readAt`.
 */
const makeSnapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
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
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: () => Effect.all({ rows: readChanged(false), cursor: Cursor.nowIsoDateTime }),
    }),
    // A webhook says the list changed, so read it now instead of within the hour.
    webhook: {
      schema: WebhookTargetSchema,
      handler: () => readChanged(true),
    },
  };
});

export const snapshot = <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  check: Effect.Effect<unknown, ConnectorError>,
) =>
  makeSnapshot(read).pipe(Effect.map(({ changes }) => ({ check: Effect.asVoid(check), changes })));

export const snapshotWithWebhook = <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) => makeSnapshot(read).pipe(Effect.map((source) => ({ check: Effect.asVoid(read), ...source })));

export const listSnapshot = <A extends object>(
  client: IntercomClientService,
  item: Schema.Decoder<A>,
  path: string,
  key: string,
  params?: Params,
) => {
  const read = client.list(item, path, key, params);
  return snapshot(read, read);
};

/** An hourly snapshot of the rows under each parent. The check reads only the first parent. */
export const perParentSnapshot = <Parent, Row extends object>(
  parents: Effect.Effect<ReadonlyArray<Parent>, ConnectorError>,
  read: (parent: Parent) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  snapshot(
    parents.pipe(
      Effect.flatMap((items) => Effect.forEach(items, read, { concurrency })),
      Effect.map((rows) => rows.flat()),
    ),
    parents.pipe(
      Effect.flatMap(([first]) => (first === undefined ? Effect.void : Effect.asVoid(read(first)))),
    ),
  );

/**
 * Rows under parents whose `updated_at` moved since the cursor. The parent
 * list is read in full, which is cheap; the children only for what changed.
 */
export const perChangedParent = <
  Parent extends { readonly updated_at?: Date | null },
  Row extends object,
>(
  parents: Effect.Effect<ReadonlyArray<Parent>, ConnectorError>,
  read: (parent: Parent) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) => {
  const readAll = (items: ReadonlyArray<Parent>) =>
    Effect.forEach(items, read, { concurrency }).pipe(Effect.map((rows) => rows.flat()));
  return {
    check: parents.pipe(
      Effect.flatMap(([first]) => (first === undefined ? Effect.void : Effect.asVoid(read(first)))),
    ),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: () =>
        parents.pipe(
          Effect.flatMap(readAll),
          Effect.map((rows) => ({ rows, hasMore: false })),
        ),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* DateTime.nowAsDate;
          const from = lookBackFrom(cursor);
          const changed = (yield* parents).filter(
            ({ updated_at }) => updated_at == null || updated_at > from,
          );
          return { rows: yield* readAll(changed), cursor: now.toISOString() };
        }),
    }),
  };
};
