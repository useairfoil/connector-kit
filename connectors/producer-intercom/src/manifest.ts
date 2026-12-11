import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";
import { webhookSubscriptions } from "./webhook/events";

const connectionFields = {
  accessToken: Manifest.secret({
    runtimeKey: "INTERCOM_ACCESS_TOKEN",
    description:
      "Access token of a private app, from the Developer Hub > your app > Authentication. Give it read permissions only.",
  }),
  region: Manifest.select({
    runtimeKey: "INTERCOM_REGION",
    description: "Where the workspace lives: `us`, `eu` or `au`.",
    values: ["us", "eu", "au"],
    default: "us",
  }),
  customObjects: Manifest.optional(
    Manifest.string({
      runtimeKey: "INTERCOM_CUSTOM_OBJECTS",
      description: "Custom object names to sync, separated by commas, such as `Order,Booking`.",
    }),
  ),
};

const webhookFields = {
  clientSecret: Manifest.optional(
    Manifest.secret({
      runtimeKey: "INTERCOM_CLIENT_SECRET",
      description:
        "Client secret of the app, from the Developer Hub > your app > Basic info. Turns on webhooks.",
    }),
  ),
};

export const IntercomConnectionConfigDef = Manifest.defineConfig(connectionFields);
export const IntercomWebhookConfigDef = Manifest.defineConfig(webhookFields);
export const IntercomConfigDef = Manifest.defineConfig({
  ...connectionFields,
  ...webhookFields,
});

export type IntercomConnectionConfig = Manifest.ConfigValuesOf<typeof IntercomConnectionConfigDef>;
export type IntercomWebhookConfig = Manifest.ConfigValuesOf<typeof IntercomWebhookConfigDef>;
export type IntercomConfig = Manifest.ConfigValuesOf<typeof IntercomConfigDef>;

type Capability = "backfill" | "changes" | "webhook";

const resource = (name: string, capabilities: ReadonlyArray<Capability>) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const all = ["backfill", "changes", "webhook"] as const;
const polled = ["backfill", "changes"] as const;
const snapshot = ["changes"] as const;
const snapshotAndWebhook = ["changes", "webhook"] as const;

export const manifest = Manifest.define({
  name: "producer-intercom",
  title: "Intercom",
  webhook: {
    path: "/webhook",
    requirement: "optional",
    events: webhookSubscriptions,
    configFields: ["clientSecret"],
    documentationUrl: "https://developers.intercom.com/docs/webhooks/setting-up-webhooks",
  },
  config: IntercomConfigDef.spec,
  resources: [
    resource("contacts", all),
    resource("contact_notes", polled),
    resource("contact_segments", snapshot),
    resource("contact_activities", snapshot),
    resource("data_events", all),
    resource("companies", all),
    resource("company_notes", polled),
    resource("conversations", all),
    resource("conversation_parts", all),
    resource("conversation_handling_events", all),
    resource("conversation_team_segments", all),
    resource("side_conversation_parts", all),
    resource("conversation_hitl_events", all),
    resource("calls", all),
    resource("call_transcript_turns", all),
    resource("tickets", all),
    resource("ticket_parts", all),
    resource("content_stats", ["webhook"]),
    resource("activity_logs", polled),
    resource("admins", snapshotAndWebhook),
    resource("teams", snapshot),
    resource("team_metrics", snapshot),
    resource("roles", snapshot),
    resource("away_status_reasons", snapshot),
    resource("office_hours_schedules", snapshot),
    resource("office_hours_exceptions", snapshot),
    resource("tags", snapshot),
    resource("segments", snapshot),
    resource("data_attributes", snapshot),
    resource("conversation_attributes", snapshot),
    resource("subscription_types", snapshot),
    resource("ticket_types", snapshot),
    resource("ticket_type_attributes", snapshot),
    resource("ticket_states", snapshot),
    resource("macros", snapshot),
    resource("help_centers", snapshot),
    resource("help_center_collections", snapshot),
    resource("help_center_redirects", snapshot),
    resource("articles", snapshotAndWebhook),
    resource("article_versions", polled),
    resource("internal_articles", snapshotAndWebhook),
    resource("folders", snapshot),
    resource("content_snippets", snapshot),
    resource("dynamic_contents", snapshotAndWebhook),
    resource("news_items", snapshot),
    resource("newsfeeds", snapshot),
    resource("audiences", snapshotAndWebhook),
    resource("brands", snapshot),
    resource("email_settings", snapshot),
    resource("data_connectors", snapshot),
    resource("data_connector_versions", polled),
    resource("data_connector_executions", all),
    resource("custom_object_instances", snapshot),
    resource("external_pages", snapshot),
    resource("content_import_sources", snapshotAndWebhook),
  ],
});
