import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";
import { webhookSubscriptions } from "./webhook/events";

const connectionFields = {
  accessToken: Manifest.secret({
    runtimeKey: "NOTION_ACCESS_TOKEN",
    description:
      "Token of an API token connection, from Notion > Developer tools > Developer connections. Give it Read content, Read comments and Read user information including email addresses.",
  }),
  plan: Manifest.select({
    runtimeKey: "NOTION_PLAN",
    description:
      "The workspace plan. `business` (Business or Enterprise) allows 10 calls a second instead of 3.",
    values: ["standard", "business"],
    default: "standard",
  }),
};

const webhookFields = {
  verificationToken: Manifest.optional(
    Manifest.secret({
      runtimeKey: "NOTION_WEBHOOK_VERIFICATION_TOKEN",
      description:
        "The `verification_token` Notion sends when you make the webhook subscription. Signs every event.",
    }),
  ),
};

export const NotionConnectionConfigDef = Manifest.defineConfig(connectionFields);
export const NotionWebhookConfigDef = Manifest.defineConfig(webhookFields);
export const NotionConfigDef = Manifest.defineConfig({ ...connectionFields, ...webhookFields });

export type NotionConnectionConfig = Manifest.ConfigValuesOf<typeof NotionConnectionConfigDef>;
export type NotionWebhookConfig = Manifest.ConfigValuesOf<typeof NotionWebhookConfigDef>;
export type NotionConfig = Manifest.ConfigValuesOf<typeof NotionConfigDef>;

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
  name: "producer-notion",
  title: "Notion",
  webhook: {
    path: "/webhook",
    requirement: "optional",
    events: webhookSubscriptions,
    configFields: ["verificationToken"],
    documentationUrl: "https://developers.notion.com/reference/webhooks",
    steps: [
      "In Notion, open your connection, then Webhooks, then Create a subscription.",
      "Paste the webhook URL and pick the events listed here.",
      "Notion sends a verification token here. Copy it into Notion's Verify box, then apply it.",
    ],
  },
  config: NotionConfigDef.spec,
  resources: [
    resource("pages", all),
    resource("blocks", all),
    resource("comments", all),
    resource("page_markdown", all),
    resource("data_sources", snapshotAndWebhook),
    resource("databases", snapshotAndWebhook),
    resource("data_source_templates", snapshot),
    resource("views", snapshotAndWebhook),
    resource("users", snapshot),
    resource("custom_emojis", snapshot),
    resource("agents", snapshot),
    resource("agent_sessions", polled),
    resource("agent_session_events", polled),
  ],
});
