import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, {
    name,
    location: `s3://warehouse/${name}`,
  });

describe("producer-attio Iceberg schemas", () => {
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
          "workspace_members.id",
          "objects.id",
          "lists.id",
          "attributes.id",
          "select_options.id",
          "statuses.id",
          "views.id",
          "activities.id",
          "webhooks.id",
          "people.id",
          "companies.id",
          "deals.id",
          "users.id",
          "workspaces.id",
          "custom_object_records.id",
          "list_entries.id",
          "activity_records.id",
          "notes.id",
          "tasks.id",
          "comments.id",
          "meetings.id",
          "call_recordings.id",
        ]
      `);
    }),
  );
});
