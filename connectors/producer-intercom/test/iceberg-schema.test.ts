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
        "contacts.id",
        "contact_notes.id",
        "contact_segments.key",
        "contact_activities.id",
        "data_events.id",
        "companies.id",
        "company_notes.id",
        "conversations.id",
        "conversation_parts.id",
        "conversation_handling_events.key",
        "conversation_team_segments.key",
        "side_conversation_parts.id",
        "conversation_hitl_events.key",
        "calls.id",
        "call_transcript_turns.key",
        "tickets.id",
        "ticket_parts.id",
        "content_stats.id",
        "activity_logs.id",
        "admins.id",
        "teams.id",
        "team_metrics.id",
        "roles.id",
        "away_status_reasons.id",
        "office_hours_schedules.id",
        "office_hours_exceptions.id",
        "tags.id",
        "segments.id",
        "data_attributes.key",
        "conversation_attributes.id",
        "subscription_types.id",
        "ticket_types.id",
        "ticket_type_attributes.id",
        "ticket_states.id",
        "macros.id",
        "help_centers.id",
        "help_center_collections.id",
        "help_center_redirects.id",
        "articles.id",
        "article_versions.id",
        "internal_articles.id",
        "folders.id",
        "content_snippets.id",
        "dynamic_contents.id",
        "news_items.id",
        "newsfeeds.id",
        "audiences.id",
        "brands.id",
        "email_settings.id",
        "data_connectors.id",
        "data_connector_versions.entity_version_id",
        "data_connector_executions.id",
        "custom_object_instances.key",
        "external_pages.id",
        "content_import_sources.id",
      ]
    `);
  }),
);
