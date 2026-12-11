import { ConnectorError, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option, Predicate, Schema, Stream } from "effect";

import type { NotionClientService } from "../client/client";

import { BlockApi, BlockSchema, CommentApi, CommentSchema } from "../schemas/content";
import { PageApi } from "../schemas/pages";
import { PlainText } from "../schemas/shared";
import { WebhookTargetSchema } from "../webhook/target";
import { concurrency } from "./shared";
import { backfillPages, firstPage, pageChanges } from "./walk";

type Block = typeof BlockSchema.Type;

const Raw = Schema.Record(Schema.String, Schema.Unknown);
const decodeBlock = Schema.decodeUnknownEffect(BlockApi);

const plainText = (richText: unknown) =>
  Option.getOrNull(Schema.decodeUnknownOption(PlainText)(richText));

// Child pages and databases are read as their own pages. A synced block copy
// shows the original's blocks, which are read on the original's page.
const followsChildren = (block: typeof BlockApi.Type, content: unknown) =>
  block.has_children &&
  block.type !== "child_page" &&
  block.type !== "child_database" &&
  !(
    block.type === "synced_block" &&
    Predicate.hasProperty(content, "synced_from") &&
    content.synced_from !== null
  );

const childrenOf = (
  client: NotionClientService,
  pageId: string,
  parentId: string,
  readAt: Date,
): Effect.Effect<ReadonlyArray<Block>, ConnectorError> =>
  client.stream(Raw, { path: `/blocks/${parentId}/children`, orEmpty: true }).pipe(
    Stream.runCollect,
    Effect.flatMap((items) =>
      Effect.forEach(
        items,
        (raw, position) =>
          decodeBlock(raw).pipe(
            Effect.mapError(
              (cause) =>
                new ConnectorError({ message: "Notion block does not match the schema", cause }),
            ),
            Effect.flatMap((block) => {
              const content = raw[block.type];
              const row: Block = {
                ...block,
                page_id: pageId,
                position,
                content: content === undefined ? null : JSON.stringify(content),
                plain_text: Predicate.hasProperty(content, "rich_text")
                  ? plainText(content.rich_text)
                  : null,
                readAt,
              };
              return followsChildren(block, content)
                ? childrenOf(client, pageId, block.id, readAt).pipe(
                    Effect.map((children) => [row, ...children]),
                  )
                : Effect.succeed([row]);
            }),
          ),
        { concurrency },
      ),
    ),
    Effect.map((rows) => rows.flat()),
  );

const blocksOf = (client: NotionClientService, pages: ReadonlyArray<PageApi>) =>
  DateTime.nowAsDate.pipe(
    Effect.flatMap((readAt) =>
      Effect.forEach(
        pages.filter((page) => !page._af_deleted),
        (page) => childrenOf(client, page.id, page.id, readAt),
        { concurrency },
      ),
    ),
    Effect.map((rows) => rows.flat()),
  );

export const makeBlocks = (client: NotionClientService) =>
  Resource.entity({
    name: "blocks",
    rowSchema: BlockSchema,
    version: "readAt",
    check: firstPage(client).pipe(
      Effect.flatMap((page) => blocksOf(client, Option.toArray(page))),
      Effect.asVoid,
    ),
    backfill: backfillPages(client, { full: false }, (pages) => blocksOf(client, pages)),
    changes: pageChanges(client, (pages) => blocksOf(client, pages)),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) =>
        client
          .find(PageApi, `/pages/${payload.id}`)
          .pipe(Effect.flatMap((page) => blocksOf(client, Option.toArray(page)))),
    },
  });

const commentsOn = (client: NotionClientService, pageId: string, blockId: string, readAt: Date) =>
  client
    .stream(CommentApi, { path: "/comments", params: { block_id: blockId }, orEmpty: true })
    .pipe(
      Stream.runCollect,
      Effect.map((comments) =>
        comments.map((comment) => ({
          ...comment,
          page_id: pageId,
          rich_text: JSON.stringify(comment.rich_text),
          plain_text: plainText(comment.rich_text) ?? "",
          attachments: comment.attachments == null ? null : JSON.stringify(comment.attachments),
          readAt,
        })),
      ),
    );

/** Comments on each page and on every block of it. */
const commentsOf = (client: NotionClientService, pages: ReadonlyArray<PageApi>) =>
  Effect.gen(function* () {
    const readAt = yield* DateTime.nowAsDate;
    const rows = yield* Effect.forEach(
      pages.filter((page) => !page._af_deleted),
      (page) =>
        childrenOf(client, page.id, page.id, readAt).pipe(
          Effect.flatMap((blocks) =>
            Effect.forEach(
              [page.id, ...blocks.map(({ id }) => id)],
              (id) => commentsOn(client, page.id, id, readAt),
              { concurrency },
            ),
          ),
        ),
      { concurrency },
    );
    return rows.flat(2);
  });

export const makeComments = (client: NotionClientService) =>
  Resource.entity({
    name: "comments",
    rowSchema: CommentSchema,
    version: "readAt",
    check: firstPage(client).pipe(
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.void,
          onSome: (page) => commentsOn(client, page.id, page.id, new Date()),
        }),
      ),
      Effect.asVoid,
    ),
    backfill: backfillPages(client, { full: false }, (pages) => commentsOf(client, pages)),
    // A new comment doesn't change its page's edit time, so once a day every
    // page is read.
    changes: pageChanges(client, (pages) => commentsOf(client, pages), "all"),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) =>
        client
          .find(PageApi, `/pages/${payload.id}`)
          .pipe(Effect.flatMap((page) => commentsOf(client, Option.toArray(page)))),
    },
  });
