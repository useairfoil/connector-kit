import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-surveymonkey Iceberg schemas", () => {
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
          "surveys.id",
          "survey_pages.id",
          "survey_questions.id",
          "question_options.key",
          "responses.id",
          "response_answers.key",
          "collectors.id",
          "collector_messages.key",
          "message_recipients.key",
          "contacts.id",
          "contact_lists.id",
          "contact_list_members.key",
          "contact_fields.id",
          "survey_folders.id",
          "webhooks.id",
          "users.id",
          "groups.id",
          "group_members.key",
          "workgroups.id",
          "workgroup_members.key",
          "workgroup_shares.id",
          "roles.id",
          "survey_categories.id",
          "survey_templates.id",
          "team_survey_templates.team_template_id",
          "survey_languages.id",
        ]
      `);
    }),
  );
});
