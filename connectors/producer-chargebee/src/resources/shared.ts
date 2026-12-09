import { type ConnectorError, Cursor, type CursorTypes, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema } from "effect";
import { createHash } from "node:crypto";

import type { ChargebeeClientService, ListRequest } from "../client/client";

export const hourly = Duration.hours(1);
export const daily = Duration.days(1);
const changesInterval = Duration.minutes(5);
// Chargebee's sync guide starts each read 5 minutes before the last one ended,
// so a slow write isn't missed.
const changesOverlap = 5 * 60;

export const IdSchema = Schema.Struct({ id: Schema.String });

/** Chargebee's time filters take Unix seconds. */
const seconds = (cursor: CursorTypes.Value) => Math.floor(Date.parse(String(cursor)) / 1000);

export type ListSource<A> = {
  readonly client: ChargebeeClientService;
  readonly item: Schema.Decoder<A>;
  readonly path: string;
  readonly request: ListRequest;
};

const withParams = <A>(source: ListSource<A>, params: ListRequest["params"]): ListRequest => ({
  ...source.request,
  params: { ...source.request.params, ...params },
});

/** Reads one record, to check the key can read the list. */
const checkList = <A>(source: ListSource<A>) =>
  source.client
    .page(source.item, source.path, {
      ...withParams(source, { limit: 1 }),
      offset: Option.none(),
    })
    .pipe(Effect.asVoid);

/**
 * Lists with a time filter. Backfill reads the whole list, since records not
 * changed since 2016-09-28 have no `updated_at` to filter on. Changes read
 * from a bit before the cursor, every 5 minutes.
 */
export const incremental = <A extends object>(
  source: ListSource<A>,
  filter: "updated_at" | "created_at" | "occurred_at",
) => ({
  check: checkList(source),
  backfill: Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor }) =>
      source.client
        .page(source.item, source.path, {
          ...source.request,
          offset: Option.fromNullishOr(typeof pageCursor === "string" ? pageCursor : undefined),
        })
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
    // The first cursor is the backfill cutoff.
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const now = yield* Cursor.nowIsoDateTime;
        const rows = yield* source.client.list(
          source.item,
          source.path,
          withParams(source, { [`${filter}[after]`]: seconds(cursor) - changesOverlap }),
        );
        return { rows, cursor: now };
      }),
  }),
});

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(
      JSON.stringify(rows, (_, value) =>
        typeof value === "bigint" ? `${value}` : value instanceof Map ? [...value] : value,
      ),
    )
    .digest("hex");

/**
 * Lists without a time filter are read in full. All rows of one read share
 * `readAt`. A list that didn't change since the last read sends nothing, so
 * the rows keep their `readAt`.
 */
const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Duration,
  check: Effect.Effect<unknown, ConnectorError>,
) {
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

/** A snapshot of a whole list, hourly unless `interval` says otherwise. */
export const listSnapshot = <A extends object>(
  source: ListSource<A>,
  interval: Duration.Duration = hourly,
) =>
  snapshot(
    source.client.list(source.item, source.path, source.request),
    interval,
    checkList(source),
  );

/**
 * A daily snapshot of the rows under each parent, such as each item. The check
 * reads only the first parent.
 */
export const perParentSnapshot = <Row extends object>(
  parents: Effect.Effect<ReadonlyArray<string>, ConnectorError>,
  read: (parent: string) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  snapshot(
    parents.pipe(
      Effect.flatMap((ids) => Effect.forEach(ids, read)),
      Effect.map((rows) => rows.flat()),
    ),
    daily,
    parents.pipe(Effect.flatMap(([first]) => (first === undefined ? Effect.void : read(first)))),
  );
