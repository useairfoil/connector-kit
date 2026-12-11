import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema, Stream, Struct } from "effect";

import type { NotionClientService } from "../client/client";

import {
  DatabaseApi,
  DatabaseSchema,
  DataSourceApi,
  DataSourceSchema,
  TemplateApi,
  TemplateSchema,
  ViewApi,
  ViewSchema,
} from "../schemas/databases";
import { concurrency, daily, hourly, perParentSnapshot, snapshot } from "./shared";

const sources = (client: NotionClientService) =>
  client
    .stream(DataSourceApi, {
      path: "/search",
      body: { filter: { property: "object", value: "data_source" } },
    })
    .pipe(Stream.runCollect);

// Databases have no list, so read the ones that data sources point to.
const databases = (client: NotionClientService) =>
  sources(client).pipe(
    Effect.map((all) => [
      ...new Set(
        all.flatMap(({ parent }) => Option.toArray(Option.fromNullishOr(parent.database_id))),
      ),
    ]),
    Effect.flatMap((ids) =>
      Effect.forEach(ids, (id) => client.find(DatabaseApi, `/databases/${id}`), { concurrency }),
    ),
    Effect.map((found) => found.flatMap(Option.toArray)),
  );

export const makeDataSources = Effect.fnUntraced(function* (client: NotionClientService) {
  return Resource.entity({
    name: "data_sources",
    rowSchema: DataSourceSchema,
    version: "readAt",
    ...(yield* snapshot(sources(client), { interval: hourly })),
  });
});

export const makeDatabases = Effect.fnUntraced(function* (client: NotionClientService) {
  return Resource.entity({
    name: "databases",
    rowSchema: DatabaseSchema,
    version: "readAt",
    ...(yield* snapshot(databases(client), { interval: hourly })),
  });
});

export const makeTemplates = Effect.fnUntraced(function* (client: NotionClientService) {
  return Resource.entity({
    name: "data_source_templates",
    rowSchema: TemplateSchema,
    version: "readAt",
    ...Struct.pick(
      yield* perParentSnapshot(
        sources(client),
        (source) =>
          client
            .stream(
              TemplateApi,
              { path: `/data_sources/${source.id}/templates`, orEmpty: true },
              "templates",
            )
            .pipe(
              Stream.runCollect,
              Effect.map((templates) =>
                templates.map((template) => ({ ...template, data_source_id: source.id })),
              ),
            ),
        hourly,
      ),
      ["check", "changes"],
    ),
  });
});

const ViewRef = Schema.Struct({ id: Schema.String });

// The list gives only view IDs, so each view takes a call. Read daily.
export const makeViews = Effect.fnUntraced(function* (client: NotionClientService) {
  return Resource.entity({
    name: "views",
    rowSchema: ViewSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      databases(client),
      (database) =>
        client
          .stream(ViewRef, { path: "/views", params: { database_id: database.id }, orEmpty: true })
          .pipe(
            Stream.runCollect,
            Effect.flatMap((refs) =>
              Effect.forEach(refs, ({ id }) => client.find(ViewApi, `/views/${id}`), {
                concurrency,
              }),
            ),
            Effect.map((views) => views.flatMap(Option.toArray)),
          ),
      daily,
    )),
  });
});
