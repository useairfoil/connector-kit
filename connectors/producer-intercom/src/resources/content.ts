import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option, Schema } from "effect";

import type { IntercomClientService } from "../client/client";

import {
  ArticleFields,
  ArticleSchema,
  ArticleVersionApi,
  ArticleVersionSchema,
  CollectionFields,
  CollectionSchema,
  ContentImportSourceFields,
  ContentImportSourceSchema,
  CustomObjectInstanceApi,
  CustomObjectInstanceSchema,
  DataConnectorExecutionApi,
  DataConnectorExecutionSchema,
  DataConnectorFields,
  DataConnectorSchema,
  DataConnectorVersionApi,
  DataConnectorVersionSchema,
  DynamicContentFields,
  DynamicContentSchema,
  ExternalPageFields,
  ExternalPageSchema,
  FolderFields,
  FolderSchema,
  HelpCenterFields,
  HelpCenterSchema,
  InternalArticleFields,
  InternalArticleSchema,
  NewsfeedFields,
  NewsfeedSchema,
  NewsItemFields,
  NewsItemSchema,
  RedirectFields,
  RedirectSchema,
  SnippetFields,
  SnippetSchema,
} from "../schemas/content";
import { Id, Time } from "../schemas/shared";
import {
  cursorDate,
  hourly,
  listSnapshot,
  perChangedParent,
  perParentSnapshot,
  snapshot,
  snapshotWithWebhook,
  unixSeconds,
} from "./shared";

const Article = Schema.Struct(ArticleFields);
const DataConnector = Schema.Struct(DataConnectorFields);
const Parent = Schema.Struct({ id: Id, updated_at: Schema.optional(Schema.NullOr(Time)) });

const withReadAt = <Row extends object>(rows: ReadonlyArray<Row>) =>
  DateTime.nowAsDate.pipe(Effect.map((readAt) => rows.map((row) => ({ ...row, readAt }))));

export const makeHelpCenters = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "help_centers",
    rowSchema: HelpCenterSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      client,
      Schema.Struct(HelpCenterFields),
      "/help_center/help_centers",
      "data",
    )),
  });
});

export const makeHelpCenterCollections = Effect.fnUntraced(function* (
  client: IntercomClientService,
) {
  return Resource.entity({
    name: "help_center_collections",
    rowSchema: CollectionSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      client,
      Schema.Struct(CollectionFields),
      "/help_center/collections",
      "data",
    )),
  });
});

export const makeHelpCenterRedirects = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "help_center_redirects",
    rowSchema: RedirectSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      client.list(Parent, "/help_center/help_centers", "data"),
      (helpCenter) =>
        client.list(
          Schema.Struct(RedirectFields),
          `/help_center/help_centers/${helpCenter.id}/redirects`,
          "data",
        ),
    )),
  });
});

export const makeArticles = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "articles",
    rowSchema: ArticleSchema,
    version: "readAt",
    ...(yield* snapshotWithWebhook(client.list(Article, "/articles", "data"))),
  });
});

export const makeArticleVersions = (client: IntercomClientService) =>
  Resource.entity({
    name: "article_versions",
    rowSchema: ArticleVersionSchema,
    version: "readAt",
    ...perChangedParent(client.list(Parent, "/articles", "data"), (article) =>
      client
        .list(ArticleVersionApi, `/articles/${article.id}/versions`, "data")
        .pipe(Effect.flatMap(withReadAt)),
    ),
  });

export const makeInternalArticles = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "internal_articles",
    rowSchema: InternalArticleSchema,
    version: "readAt",
    ...(yield* snapshotWithWebhook(
      client.list(Schema.Struct(InternalArticleFields), "/internal_articles", "data"),
    )),
  });
});

export const makeFolders = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "folders",
    rowSchema: FolderSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(FolderFields), "/folders", "data")),
  });
});

export const makeContentSnippets = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "content_snippets",
    rowSchema: SnippetSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(SnippetFields), "/content_snippets", "data")),
  });
});

export const makeDynamicContents = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "dynamic_contents",
    rowSchema: DynamicContentSchema,
    version: "readAt",
    ...(yield* snapshotWithWebhook(
      client.list(Schema.Struct(DynamicContentFields), "/dynamic_contents", "data"),
    )),
  });
});

export const makeNewsItems = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "news_items",
    rowSchema: NewsItemSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(NewsItemFields), "/news/news_items", "data")),
  });
});

export const makeNewsfeeds = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "newsfeeds",
    rowSchema: NewsfeedSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(NewsfeedFields), "/news/newsfeeds", "data")),
  });
});

export const makeExternalPages = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "external_pages",
    rowSchema: ExternalPageSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      client,
      Schema.Struct(ExternalPageFields),
      "/ai/external_pages",
      "data",
    )),
  });
});

export const makeContentImportSources = Effect.fnUntraced(function* (
  client: IntercomClientService,
) {
  return Resource.entity({
    name: "content_import_sources",
    rowSchema: ContentImportSourceSchema,
    version: "readAt",
    ...(yield* snapshotWithWebhook(
      client.list(Schema.Struct(ContentImportSourceFields), "/ai/content_import_sources", "data"),
    )),
  });
});

export const makeDataConnectors = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "data_connectors",
    rowSchema: DataConnectorSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, DataConnector, "/data_connectors", "data")),
  });
});

export const makeDataConnectorVersions = (client: IntercomClientService) =>
  Resource.entity({
    name: "data_connector_versions",
    rowSchema: DataConnectorVersionSchema,
    version: "readAt",
    ...perChangedParent(client.list(Parent, "/data_connectors", "data"), (connector) =>
      client
        .list(DataConnectorVersionApi, `/data_connectors/${connector.id}/versions`, "data")
        .pipe(
          Effect.map((versions) =>
            versions.map((version) => ({ ...version, data_connector_id: connector.id })),
          ),
          Effect.flatMap(withReadAt),
        ),
    ),
  });

export const ExecutionTarget = Schema.Struct({
  data_connector_id: Schema.String,
  id: Schema.String,
});

const executionsBetween = (client: IntercomClientService, from: Date, to: Date) =>
  client.list(Parent, "/data_connectors", "data").pipe(
    Effect.flatMap((connectors) =>
      Effect.forEach(connectors, (connector) =>
        client.list(
          DataConnectorExecutionApi,
          `/data_connectors/${connector.id}/execution_results`,
          "data",
          { start_ts: unixSeconds(from), end_ts: unixSeconds(to), per_page: 30 },
        ),
      ),
    ),
    Effect.map((lists) => lists.flat()),
  );

export const makeDataConnectorExecutions = (client: IntercomClientService) =>
  Resource.entity({
    name: "data_connector_executions",
    rowSchema: DataConnectorExecutionSchema,
    version: "created_at",
    check: DateTime.nowAsDate.pipe(
      Effect.flatMap((now) => executionsBetween(client, now, now)),
      Effect.asVoid,
    ),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ cutoff }) =>
        executionsBetween(client, new Date(0), cursorDate(cutoff)).pipe(
          Effect.map((rows) => ({ rows, hasMore: false })),
        ),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* DateTime.nowAsDate;
          const rows = yield* executionsBetween(client, cursorDate(cursor), now);
          return { rows, cursor: now.toISOString() };
        }),
    }),
    webhook: {
      schema: ExecutionTarget,
      handler: ({ payload }) =>
        client
          .find(
            DataConnectorExecutionApi,
            `/data_connectors/${payload.data_connector_id}/execution_results/${payload.id}`,
          )
          .pipe(Effect.map(Option.toArray)),
    },
  });

/** Custom object types have no list, so the user names them in config. */
export const makeCustomObjectInstances = Effect.fnUntraced(function* (
  client: IntercomClientService,
  types: ReadonlyArray<string>,
) {
  const read = Effect.forEach(types, (type) =>
    client.list(CustomObjectInstanceApi, `/custom_object_instances/${type}`, "data"),
  ).pipe(
    Effect.map((lists) =>
      lists.flat().map((instance) => ({ ...instance, key: `${instance.type}:${instance.id}` })),
    ),
  );
  return Resource.entity({
    name: "custom_object_instances",
    rowSchema: CustomObjectInstanceSchema,
    version: "readAt",
    ...(yield* snapshot(read, read)),
  });
});
