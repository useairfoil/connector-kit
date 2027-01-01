import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { EventSchema } from "../src/schemas/events";
import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-mixpanel Iceberg schemas", () => {
  it.effect("compiles every table with its key", () =>
    Effect.gen(function* () {
      const keys = yield* Effect.forEach(Object.entries(tableSchemas), ([name, schema]) =>
        compile(name, schema).pipe(
          Effect.map(({ schema }) =>
            schema.fields
              .filter((field) => schema["identifier-field-ids"]?.includes(field.id))
              .map((field) => `${name}.${field.name}`),
          ),
        ),
      );

      expect(keys.flat()).toMatchInlineSnapshot(`
        [
          "events.id",
          "user_profiles.distinct_id",
          "group_profiles.id",
          "cohorts.id",
          "cohort_members.id",
          "annotations.id",
          "annotation_tags.id",
          "data_definitions.id",
          "data_definition_tags.id",
          "feature_flags.id",
          "experiments.id",
          "lookup_tables.id",
          "warehouse_imports.id",
        ]
      `);
    }),
  );

  it.effect("compiles events with the Iceberg types", () =>
    Effect.gen(function* () {
      const { schema } = yield* compile("events", EventSchema);

      expect(
        schema.fields.map(({ name, required, type }) => ({
          name,
          required,
          type: typeof type === "string" ? type : type.type,
        })),
      ).toMatchInlineSnapshot(`
        [
          {
            "name": "id",
            "required": true,
            "type": "string",
          },
          {
            "name": "event",
            "required": false,
            "type": "string",
          },
          {
            "name": "time",
            "required": false,
            "type": "timestamptz",
          },
          {
            "name": "distinct_id",
            "required": false,
            "type": "string",
          },
          {
            "name": "insert_id",
            "required": false,
            "type": "string",
          },
          {
            "name": "processed_at",
            "required": false,
            "type": "timestamptz",
          },
          {
            "name": "device_id",
            "required": false,
            "type": "string",
          },
          {
            "name": "user_id",
            "required": false,
            "type": "string",
          },
          {
            "name": "current_url",
            "required": false,
            "type": "string",
          },
          {
            "name": "city",
            "required": false,
            "type": "string",
          },
          {
            "name": "region",
            "required": false,
            "type": "string",
          },
          {
            "name": "country_code",
            "required": false,
            "type": "string",
          },
          {
            "name": "os",
            "required": false,
            "type": "string",
          },
          {
            "name": "browser",
            "required": false,
            "type": "string",
          },
          {
            "name": "lib",
            "required": false,
            "type": "string",
          },
          {
            "name": "properties",
            "required": false,
            "type": "map",
          },
        ]
      `);
    }),
  );
});
