import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { MemberSchema } from "../src/schemas/audiences";
import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-mailchimp Iceberg schemas", () => {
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
          "lists.id",
          "list_members.key",
          "merge_fields.key",
          "interest_categories.id",
          "interests.id",
          "segments.key",
          "segment_members.key",
          "signup_forms.list_id",
          "list_webhooks.id",
          "list_growth_history.key",
          "list_activity.key",
          "list_locations.key",
          "list_email_clients.key",
          "abuse_reports.key",
          "campaigns.id",
          "campaign_folders.id",
          "campaign_feedback.key",
          "campaign_reports.id",
          "campaign_email_activity.key",
          "campaign_recipients.key",
          "campaign_unsubscribes.key",
          "campaign_links.key",
          "campaign_domain_performance.key",
          "campaign_locations.key",
          "campaign_product_activity.key",
          "automations.id",
          "automation_emails.id",
          "automation_queue.key",
          "automation_removed_subscribers.key",
          "templates.id",
          "template_folders.id",
          "files.id",
          "file_folders.id",
          "landing_pages.id",
          "landing_page_reports.id",
          "surveys.id",
          "survey_questions.key",
          "survey_answers.key",
          "sms_campaigns.id",
          "verified_domains.domain",
          "stores.id",
          "connected_sites.foreign_id",
          "customers.key",
          "products.key",
          "product_variants.key",
          "product_images.key",
          "orders.key",
          "order_lines.key",
          "carts.key",
          "cart_lines.key",
          "promo_rules.key",
          "promo_codes.key",
        ]
      `);
    }),
  );

  it.effect("compiles members with the Iceberg types", () =>
    Effect.gen(function* () {
      const { schema } = yield* compile("list_members", MemberSchema);

      expect(
        schema.fields.map(
          ({ name, required, type }) =>
            `${name}${required ? "" : "?"}: ${typeof type === "string" ? type : type.type}`,
        ),
      ).toMatchInlineSnapshot(`
        [
          "key: string",
          "id?: string",
          "email_address?: string",
          "unique_email_id?: string",
          "contact_id?: string",
          "full_name?: string",
          "web_id?: long",
          "email_type?: string",
          "status?: string",
          "unsubscribe_reason?: string",
          "consents_to_one_to_one_messaging?: boolean",
          "sms_phone_number?: string",
          "sms_subscription_status?: string",
          "sms_subscription_last_updated?: timestamptz",
          "merge_fields?: map",
          "interests?: map",
          "stats?: struct",
          "ip_signup?: string",
          "timestamp_signup?: timestamptz",
          "ip_opt?: string",
          "timestamp_opt?: timestamptz",
          "member_rating?: double",
          "last_changed?: timestamptz",
          "language?: string",
          "vip?: boolean",
          "email_client?: string",
          "location?: struct",
          "marketing_permissions?: list",
          "last_note?: struct",
          "source?: string",
          "tags_count?: double",
          "tags?: list",
          "list_id?: string",
        ]
      `);
    }),
  );
});
