import { ConnectorError, Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { RipplingClientService } from "../client/client";

import {
  CustomObjectFieldFields,
  CustomObjectFields,
  CustomObjectFieldSchema,
  CustomObjectRecordFields,
  CustomObjectRecordSchema,
  CustomObjectSchema,
  ObjectCategoryFields,
  ObjectCategorySchema,
} from "../schemas/objects";
import { Optional } from "../schemas/shared";
import { hourly, perParentRows, daily, type ResourceContext, snapshot } from "./shared";

export const makeCustomObjects = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "custom_objects",
    rowSchema: CustomObjectSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(CustomObjectFields), "/custom-objects/"))),
  });
});

export const makeObjectCategories = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "object_categories",
    rowSchema: ObjectCategorySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(ObjectCategoryFields), "/object-categories/"))),
  });
});

const customObjects = (client: RipplingClientService) =>
  client
    .list(Schema.Struct({ api_name: Optional(Schema.String) }), "/custom-objects/")
    .pipe(
      Effect.map((objects) => objects.flatMap(({ api_name }) => (api_name ? [{ api_name }] : []))),
    );

export const makeCustomObjectFields = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  const read = perParentRows(customObjects(client), (object) =>
    client
      .list(Schema.Struct(CustomObjectFieldFields), `/custom-objects/${object.api_name}/fields/`)
      .pipe(
        Effect.map((rows) => rows.map((row) => ({ ...row, key: `${object.api_name}:${row.id}` }))),
      ),
  );
  return Resource.entity({
    name: "custom_object_fields",
    rowSchema: CustomObjectFieldSchema,
    version: "readAt",
    ...(yield* snapshot(read.rows, daily, read.check)),
  });
});

const RecordFieldsSchema = Schema.Struct(CustomObjectRecordFields);
// `__meta` lists fields the token can't see. It isn't a field of the record.
const notValues = new Set([...Object.keys(CustomObjectRecordFields), "__meta"]);

/**
 * Records carry the company's own fields next to the fixed ones. The fixed
 * ones are decoded, the others go in `values` as JSON.
 */
const toRecordRow = (object: string, raw: Readonly<Record<string, unknown>>) =>
  Schema.decodeUnknownEffect(RecordFieldsSchema)(raw).pipe(
    Effect.mapError(
      (error) =>
        new ConnectorError({
          message: `Rippling record of ${object} does not match the schema`,
          cause: error,
        }),
    ),
    Effect.map((fixed) => ({
      ...fixed,
      custom_object: object,
      values: new Map(
        Object.entries(raw)
          .filter(([name]) => !notValues.has(name))
          .map(([name, value]) => [name, JSON.stringify(value)]),
      ),
      key: `${object}:${fixed.id}`,
    })),
  );

export const makeCustomObjectRecords = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  const read = perParentRows(customObjects(client), (object) =>
    client
      .list(
        Schema.Record(Schema.String, Schema.Unknown),
        `/custom-objects/${object.api_name}/records/`,
      )
      .pipe(
        Effect.flatMap((rows) => Effect.forEach(rows, (raw) => toRecordRow(object.api_name, raw))),
      ),
  );
  return Resource.entity({
    name: "custom_object_records",
    rowSchema: CustomObjectRecordSchema,
    version: "readAt",
    ...(yield* snapshot(read.rows, hourly, read.check)),
  });
});
