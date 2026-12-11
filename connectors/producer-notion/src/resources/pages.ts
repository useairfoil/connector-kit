import { type ConnectorError, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option, Schema, Stream } from "effect";

import type { NotionClientService } from "../client/client";

import { PageApi, PageMarkdownApi, PageMarkdownSchema, PageSchema } from "../schemas/pages";
import { WebhookTargetSchema } from "../webhook/target";
import { concurrency } from "./shared";
import { backfillPages, firstPage, inDataSource, pageChanges } from "./walk";

const Value = Schema.Struct({
  id: Schema.String,
  type: Schema.String,
  has_more: Schema.optional(Schema.Boolean),
  people: Schema.optional(Schema.Array(Schema.Unknown)),
  rollup: Schema.optional(
    Schema.Struct({ type: Schema.String, array: Schema.optional(Schema.Array(Schema.Unknown)) }),
  ),
  title: Schema.optional(Schema.Array(Schema.Struct({ plain_text: Schema.String }))),
});
const decodeValue = Schema.decodeUnknownOption(Value);

const Item = Schema.Record(Schema.String, Schema.Unknown);

// Pages hold up to 25 related pages, and may leave out people past 25. A
// rollup over them is cut the same way. Read the rest from the property item.
const cut = 25;

const complete = (
  client: NotionClientService,
  pageId: string,
  value: unknown,
): Effect.Effect<unknown, ConnectorError> =>
  Option.match(decodeValue(value), {
    onNone: () => Effect.succeed(value),
    onSome: (known) => {
      const more =
        known.has_more === true ||
        (known.people?.length ?? 0) >= cut ||
        (known.rollup?.array?.length ?? 0) >= cut;
      if (!more) return Effect.succeed(value);
      return client.stream(Item, { path: `/pages/${pageId}/properties/${known.id}` }).pipe(
        Stream.runCollect,
        Effect.map((items) =>
          known.type === "rollup"
            ? { ...known, rollup: { ...known.rollup, array: items } }
            : { ...known, [known.type]: items.map((item) => item[known.type]), has_more: false },
        ),
      );
    },
  });

const titleOf = (properties: Readonly<Record<string, unknown>>) =>
  Object.values(properties)
    .flatMap((value) => Option.toArray(decodeValue(value)))
    .find(({ type }) => type === "title")
    ?.title?.map(({ plain_text }) => plain_text)
    .join("") ?? "";

type PageRow = typeof PageSchema.Type;
type PageDelete = { readonly id: string; readonly readAt: Date; readonly _af_deleted: true };

const toRow = (
  client: NotionClientService,
  page: PageApi,
  readAt: Date,
): Effect.Effect<PageRow, ConnectorError> =>
  Effect.forEach(
    Object.entries(page.properties),
    ([name, value]) =>
      complete(client, page.id, value).pipe(
        Effect.map((full) => [name, JSON.stringify(full)] as const),
      ),
    { concurrency },
  ).pipe(
    Effect.map((properties) => ({
      ...page,
      title: titleOf(page.properties),
      properties: new Map(properties),
      readAt,
    })),
  );

const deletedRow = (id: string, readAt: Date): PageDelete => ({ id, readAt, _af_deleted: true });

/**
 * Rows for pages from search or a title-only query. A row of a database is
 * read again by ID for all its properties. A page that is gone or no longer
 * shared (`404`) is skipped: we can't tell which, so its row stays.
 */
const readPages = (client: NotionClientService, pages: ReadonlyArray<PageApi>) =>
  Effect.gen(function* () {
    const readAt = yield* DateTime.nowAsDate;
    const rows = yield* Effect.forEach(
      pages,
      (page): Effect.Effect<ReadonlyArray<PageRow | PageDelete>, ConnectorError> =>
        page._af_deleted
          ? Effect.succeed([deletedRow(page.id, readAt)])
          : inDataSource(page)
            ? client.find(PageApi, `/pages/${page.id}`).pipe(
                Effect.flatMap(
                  Option.match({
                    onNone: () => Effect.succeed([]),
                    onSome: (
                      full,
                    ): Effect.Effect<ReadonlyArray<PageRow | PageDelete>, ConnectorError> =>
                      full._af_deleted
                        ? Effect.succeed([deletedRow(full.id, readAt)])
                        : toRow(client, full, readAt).pipe(Effect.map((row) => [row])),
                  }),
                ),
              )
            : toRow(client, page, readAt).pipe(Effect.map((row) => [row])),
      { concurrency },
    );
    return rows.flat();
  });

export const makePages = (client: NotionClientService) =>
  Resource.entity({
    name: "pages",
    rowSchema: PageSchema,
    version: "readAt",
    check: Effect.asVoid(firstPage(client)),
    backfill: backfillPages(client, { full: true }, (pages) =>
      DateTime.nowAsDate.pipe(
        Effect.flatMap((readAt) =>
          Effect.forEach(pages, (page) => toRow(client, page, readAt), { concurrency }),
        ),
      ),
    ),
    changes: pageChanges(client, (pages) => readPages(client, pages)),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) =>
        client
          .find(PageApi, `/pages/${payload.id}`)
          .pipe(Effect.flatMap((page) => readPages(client, Option.toArray(page)))),
    },
  });

const markdownOf = (client: NotionClientService, pageId: string, readAt: Date) =>
  client
    .find(PageMarkdownApi, `/pages/${pageId}/markdown`)
    .pipe(
      Effect.map((markdown) =>
        Option.toArray(markdown).map((page) => ({ ...page, page_id: pageId, readAt })),
      ),
    );

const markdownRows = (client: NotionClientService, pages: ReadonlyArray<PageApi>) =>
  DateTime.nowAsDate.pipe(
    Effect.flatMap((readAt) =>
      Effect.forEach(
        pages.filter((page) => !page._af_deleted),
        (page) => markdownOf(client, page.id, readAt),
        { concurrency },
      ),
    ),
    Effect.map((rows) => rows.flat()),
  );

export const makePageMarkdown = (client: NotionClientService) =>
  Resource.entity({
    name: "page_markdown",
    rowSchema: PageMarkdownSchema,
    version: "readAt",
    check: firstPage(client).pipe(
      Effect.flatMap((page) => markdownRows(client, Option.toArray(page))),
      Effect.asVoid,
    ),
    backfill: backfillPages(client, { full: false }, (pages) => markdownRows(client, pages)),
    changes: pageChanges(client, (pages) => markdownRows(client, pages)),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) =>
        DateTime.nowAsDate.pipe(Effect.flatMap((readAt) => markdownOf(client, payload.id, readAt))),
    },
  });
