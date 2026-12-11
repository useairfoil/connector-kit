import { ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Order, Schema, Stream } from "effect";

import type { NotionClientService, Request } from "../client/client";

import { PageApi } from "../schemas/pages";
import { changesInterval } from "./shared";

// Notion rounds edit times down to the minute, and search takes a while to
// see edits. Each read looks back this far.
const lookBack = Duration.minutes(10);

const SourceRef = Schema.Struct({
  id: Schema.String,
  properties: Schema.Record(Schema.String, Schema.Struct({ id: Schema.String })),
});
type SourceRef = typeof SourceRef.Type;

const searchFor = (value: "page" | "data_source", body: Record<string, unknown> = {}) => ({
  path: "/search",
  body: { filter: { property: "object", value }, ...body },
});

/** Data sources the connection can see, by ID. */
const dataSources = (client: NotionClientService) =>
  client.stream(SourceRef, searchFor("data_source")).pipe(
    Stream.runCollect,
    Effect.map((sources) => [...sources].sort(Order.mapInput(Order.String, ({ id }) => id))),
  );

/**
 * A data source query. Pages hold only the title unless `filter_properties`
 * names more, so `full` asks for every column.
 */
const queryOf = (source: SourceRef, body: Record<string, unknown>, full: boolean): Request => ({
  path: `/data_sources/${source.id}/query`,
  params: full ? { filter_properties: Object.values(source.properties).map(({ id }) => id) } : {},
  body: { result_type: "page", ...body },
});

/**
 * Pages of a data source edited since `from`, in or out of the trash, with
 * only their title. A query stops at 10,000 rows, so it starts again from the
 * last time read.
 */
const editedIn = (
  client: NotionClientService,
  source: SourceRef,
  from: Date,
): Effect.Effect<ReadonlyArray<PageApi>, ConnectorError> => {
  const read = (from: Date, cursor: Option.Option<string>, found: ReadonlyArray<PageApi>) =>
    client
      .page(
        PageApi,
        queryOf(
          source,
          {
            filter: {
              timestamp: "last_edited_time",
              last_edited_time: { on_or_after: from.toISOString() },
            },
            sorts: [{ timestamp: "last_edited_time", direction: "ascending" }],
            archive_status: "all",
          },
          false,
        ),
        cursor,
      )
      .pipe(
        Effect.flatMap((page): Effect.Effect<ReadonlyArray<PageApi>, ConnectorError> => {
          const all = [...found, ...page.items];
          const last = page.items.at(-1);
          if (Option.isSome(page.next)) return read(from, page.next, all);
          if (page.incomplete && last !== undefined && last.last_edited_time > from) {
            return read(last.last_edited_time, Option.none(), all);
          }
          return Effect.succeed(all);
        }),
      );
  return read(from, Option.none(), []);
};

const BackfillCursor = Schema.Struct({
  /** The data source being read, or none once search reads the other pages. */
  source: Schema.NullOr(Schema.String),
  cursor: Schema.NullOr(Schema.String),
  /** Set when a query hit its 10,000-row limit and starts again from this time. */
  from: Schema.NullOr(Schema.String),
});
const CursorJson = Schema.fromJsonString(BackfillCursor);
const encodeCursor = Schema.encodeSync(CursorJson);

/**
 * Pages created by the cutoff, page by page: the rows of each data source,
 * then pages outside data sources from search.
 */
export const backfillPages = <Row extends object>(
  client: NotionClientService,
  options: { readonly full: boolean },
  rows: (pages: ReadonlyArray<PageApi>) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      Effect.gen(function* () {
        const at =
          typeof pageCursor === "string"
            ? yield* Schema.decodeEffect(CursorJson)(pageCursor).pipe(
                Effect.mapError(
                  (cause) => new ConnectorError({ message: "Invalid backfill cursor", cause }),
                ),
              )
            : undefined;
        const cutoffDate = DateTime.toDate(DateTime.makeUnsafe(String(cutoff)));
        const created = (page: PageApi) => page.created_time <= cutoffDate;
        const done = (pages: ReadonlyArray<PageApi>, next: typeof BackfillCursor.Type | null) =>
          rows(pages.filter(created)).pipe(
            Effect.map((rows) => ({
              rows,
              hasMore: next !== null,
              ...(next === null ? {} : { nextPageCursor: encodeCursor(next) }),
            })),
          );

        if (at === undefined || at.source !== null) {
          const sources = yield* dataSources(client);
          const source = sources.find(({ id }) => at === undefined || id >= (at.source ?? ""));
          if (source === undefined)
            return yield* done([], { source: null, cursor: null, from: null });
          const startedAfter = at?.source === source.id ? at : undefined;
          const page = yield* client.page(
            PageApi,
            queryOf(
              source,
              {
                filter: {
                  and: [
                    { timestamp: "created_time", created_time: { on_or_before: String(cutoff) } },
                    ...(startedAfter?.from == null
                      ? []
                      : [
                          {
                            timestamp: "created_time",
                            created_time: { on_or_after: startedAfter.from },
                          },
                        ]),
                  ],
                },
                sorts: [{ timestamp: "created_time", direction: "ascending" }],
              },
              options.full,
            ),
            Option.fromNullishOr(startedAfter?.cursor),
          );
          const last = page.items.at(-1);
          const after = sources.find(({ id }) => id > source.id);
          return yield* done(
            page.items,
            Option.isSome(page.next)
              ? { source: source.id, cursor: page.next.value, from: startedAfter?.from ?? null }
              : page.incomplete && last !== undefined
                ? { source: source.id, cursor: null, from: last.created_time.toISOString() }
                : { source: after?.id ?? null, cursor: null, from: null },
          );
        }

        const page = yield* client.page(
          PageApi,
          searchFor("page", { sort: { timestamp: "last_edited_time", direction: "ascending" } }),
          Option.fromNullishOr(at.cursor),
        );
        return yield* done(
          page.items.filter(({ parent }) => parent.type !== "data_source_id"),
          Option.isSome(page.next) ? { source: null, cursor: page.next.value, from: null } : null,
        );
      }),
  });

/** Pages that search shows as edited since `from`, newest first, in or out of the trash. */
const searchEdited = (client: NotionClientService, from: Date, trash: boolean) =>
  client
    .stream(
      PageApi,
      searchFor("page", {
        ...(trash ? { filter: { property: "object", value: "page", in_trash: true } } : {}),
        sort: { timestamp: "last_edited_time", direction: "descending" },
      }),
    )
    .pipe(
      Stream.takeWhile((page) => page.last_edited_time >= from),
      Stream.runCollect,
    );

/** Every page, with only its title: the rows of each data source, then the other pages from search. */
const allPages = (client: NotionClientService) =>
  Effect.all([
    dataSources(client).pipe(
      Effect.flatMap((sources) =>
        Effect.forEach(sources, (source) => editedIn(client, source, new Date(0))),
      ),
    ),
    searchEdited(client, new Date(0), false),
  ]).pipe(
    Effect.map(([rows, other]) => [...rows.flat(), ...other.filter((page) => !inDataSource(page))]),
  );

/**
 * Pages edited since the cursor, with only their title. Search finds them
 * quickly but can miss some, so the first run of each UTC day also queries
 * every data source since the day before. With `daily: "all"`, that run reads
 * every page instead.
 */
const changedPages = (
  client: NotionClientService,
  cursor: string,
  daily: "edited" | "all" = "edited",
) =>
  Effect.gen(function* () {
    const now = yield* DateTime.now;
    const last = DateTime.makeUnsafe(cursor);
    const from = DateTime.toDate(DateTime.subtractDuration(last, lookBack));
    const [edited, trashed] = yield* Effect.all([
      searchEdited(client, from, false),
      searchEdited(client, from, true),
    ]);
    const newDay =
      DateTime.formatIsoDate(DateTime.startOf(last, "day")) !==
      DateTime.formatIsoDate(DateTime.startOf(now, "day"));
    const queried = !newDay
      ? []
      : daily === "all"
        ? yield* allPages(client)
        : yield* dataSources(client).pipe(
            Effect.flatMap((sources) =>
              Effect.forEach(sources, (source) =>
                editedIn(
                  client,
                  source,
                  DateTime.toDate(
                    DateTime.subtractDuration(DateTime.startOf(last, "day"), lookBack),
                  ),
                ),
              ),
            ),
            Effect.map((pages) => pages.flat()),
          );
    const pages = new Map([...queried, ...edited, ...trashed].map((page) => [page.id, page]));
    return { pages: [...pages.values()], cursor: DateTime.formatIso(now) };
  });

/** Reads rows for pages edited since the last run, every 5 minutes. */
export const pageChanges = <Row extends object>(
  client: NotionClientService,
  rows: (pages: ReadonlyArray<PageApi>) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  daily: "edited" | "all" = "edited",
) =>
  Fetch.changes({
    cursor: Cursor.isoDateTime(),
    interval: changesInterval,
    fetch: ({ cursor }) =>
      changedPages(client, String(cursor), daily).pipe(
        Effect.flatMap(({ pages, cursor }) =>
          rows(pages).pipe(Effect.map((rows) => ({ rows, cursor }))),
        ),
      ),
  });

/** One page the connection can see, for checks. */
export const firstPage = (client: NotionClientService) =>
  client
    .page(
      PageApi,
      { ...searchFor("page"), body: { ...searchFor("page").body, page_size: 1 } },
      Option.none(),
    )
    .pipe(Effect.map(({ items }) => Option.fromNullishOr(items[0])));

export const inDataSource = (page: PageApi) => page.parent.type === "data_source_id";
