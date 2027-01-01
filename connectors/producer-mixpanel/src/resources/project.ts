import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema, Stream } from "effect";

import type { MixpanelClientService, Request } from "../client/client";

import {
  AnnotationFields,
  AnnotationSchema,
  AnnotationTagFields,
  AnnotationTagSchema,
} from "../schemas/annotations";
import {
  ExperimentFields,
  ExperimentSchema,
  FeatureFlagFields,
  FeatureFlagSchema,
} from "../schemas/experiments";
import {
  LookupTableFields,
  LookupTableSchema,
  WarehouseImportFields,
  WarehouseImportSchema,
} from "../schemas/imports";
import {
  DataDefinitionFields,
  DataDefinitionSchema,
  DataDefinitionTagFields,
  DataDefinitionTagSchema,
} from "../schemas/lexicon";
import { daily, hourly, snapshot } from "./shared";

/** Most lists come as `{ status, results }`. Lookup tables send `null` when empty. */
const results = <A>(client: MixpanelClientService, item: Schema.Decoder<A>, request: Request) =>
  client
    .json(Schema.Struct({ results: Schema.NullOr(Schema.Array(item)) }), request)
    .pipe(Effect.map((body) => body.results ?? []));

/** Platform API lists, paged by `next_cursor`. */
const platformList = <A>(client: MixpanelClientService, item: Schema.Decoder<A>, path: string) =>
  Stream.paginate(Option.none<string>(), (cursor) =>
    client
      .json(
        Schema.Struct({
          results: Schema.Array(item),
          pagination: Schema.Struct({ next_cursor: Schema.NullOr(Schema.String) }),
        }),
        {
          api: "platform",
          path,
          params: { page_size: 1000, cursor: Option.getOrUndefined(cursor) },
        },
      )
      .pipe(
        Effect.map(
          (body) =>
            [
              body.results,
              Option.map(Option.fromNullOr(body.pagination.next_cursor), Option.some),
            ] as const,
        ),
      ),
  ).pipe(Stream.runCollect);

export const makeProjectResources = Effect.fnUntraced(function* (client: MixpanelClientService) {
  const project = `/projects/${client.projectId}`;
  const workspace = `/workspaces/${client.workspaceId}`;

  return [
    Resource.entity({
      name: "annotations",
      rowSchema: AnnotationSchema,
      version: "readAt",
      ...(yield* snapshot(
        results(client, Schema.Struct(AnnotationFields), {
          api: "app",
          path: `${project}/annotations`,
        }),
        hourly,
      )),
    }),
    Resource.entity({
      name: "annotation_tags",
      rowSchema: AnnotationTagSchema,
      version: "readAt",
      ...(yield* snapshot(
        results(client, Schema.Struct(AnnotationTagFields), {
          api: "app",
          path: `${project}/annotations/tags`,
        }),
        hourly,
      )),
    }),
    Resource.entity({
      name: "data_definitions",
      rowSchema: DataDefinitionSchema,
      version: "readAt",
      ...(yield* snapshot(
        platformList(client, Schema.Struct(DataDefinitionFields), `${project}/data-definitions`),
        daily,
      )),
    }),
    Resource.entity({
      name: "data_definition_tags",
      rowSchema: DataDefinitionTagSchema,
      version: "readAt",
      ...(yield* snapshot(
        platformList(
          client,
          Schema.Struct(DataDefinitionTagFields),
          `${project}/data-definition-tags`,
        ),
        daily,
      )),
    }),
    Resource.entity({
      name: "feature_flags",
      rowSchema: FeatureFlagSchema,
      version: "readAt",
      ...(yield* snapshot(
        results(client, Schema.Struct(FeatureFlagFields), {
          api: "app",
          path: `${project}${workspace}/feature-flags`,
          params: { include_archived: true },
        }),
        hourly,
      )),
    }),
    Resource.entity({
      name: "experiments",
      rowSchema: ExperimentSchema,
      version: "readAt",
      ...(yield* snapshot(
        results(client, Schema.Struct(ExperimentFields), {
          api: "app",
          path: `${workspace}/experiments`,
        }),
        hourly,
      )),
    }),
    Resource.entity({
      name: "lookup_tables",
      rowSchema: LookupTableSchema,
      version: "readAt",
      ...(yield* snapshot(
        results(client, Schema.Struct(LookupTableFields), {
          api: "ingestion",
          path: "/lookup-tables",
        }),
        daily,
      )),
    }),
    Resource.entity({
      name: "warehouse_imports",
      rowSchema: WarehouseImportSchema,
      version: "readAt",
      ...(yield* snapshot(
        results(client, Schema.Struct(WarehouseImportFields), {
          api: "app",
          path: `${project}/warehouse-sources/imports`,
        }),
        daily,
      )),
    }),
  ];
});
