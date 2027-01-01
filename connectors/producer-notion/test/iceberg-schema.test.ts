import { expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { tableSchemas } from "../src/tables";

it.effect("compiles every table with its key", () =>
  Effect.gen(function* () {
    const keys = yield* Effect.forEach(Object.entries(tableSchemas), ([name, schema]) =>
      Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` }).pipe(
        Effect.map(({ schema }) =>
          schema.fields
            .filter((field) => schema["identifier-field-ids"]?.includes(field.id))
            .map((field) => `${name}.${field.name}`),
        ),
      ),
    );

    expect(keys.flat()).toMatchInlineSnapshot(`
      [
        "pages.id",
        "blocks.id",
        "comments.id",
        "page_markdown.page_id",
        "data_sources.id",
        "databases.id",
        "data_source_templates.id",
        "views.id",
        "users.id",
        "custom_emojis.id",
        "agents.id",
        "agent_sessions.id",
        "agent_session_events.id",
      ]
    `);
  }),
);
