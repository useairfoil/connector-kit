import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const MailchimpConfigDef = Manifest.defineConfig({
  apiKey: Manifest.secret({
    runtimeKey: "MAILCHIMP_API_KEY",
    description:
      "Mailchimp API key, from Profile > Extras > API keys. It ends with the data center, such as `-us6`.",
  }),
  lookbackDays: Manifest.number({
    runtimeKey: "MAILCHIMP_LOOKBACK_DAYS",
    description: "Days after a send that campaign reports are read again.",
    integer: true,
    minimum: 1,
    default: 30,
  }),
});

export type MailchimpConfig = Manifest.ConfigValuesOf<typeof MailchimpConfigDef>;

const resource = (name: string, capabilities: ReadonlyArray<"backfill" | "changes">) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const polled = ["backfill", "changes"] as const;
const snapshot = ["changes"] as const;

export const manifest = Manifest.define({
  name: "producer-mailchimp",
  title: "Mailchimp",
  config: MailchimpConfigDef.spec,
  resources: [
    resource("lists", snapshot),
    resource("list_members", polled),
    resource("merge_fields", snapshot),
    resource("interest_categories", snapshot),
    resource("interests", snapshot),
    resource("segments", snapshot),
    resource("segment_members", snapshot),
    resource("signup_forms", snapshot),
    resource("list_webhooks", snapshot),
    resource("list_growth_history", snapshot),
    resource("list_activity", snapshot),
    resource("list_locations", snapshot),
    resource("list_email_clients", snapshot),
    resource("abuse_reports", snapshot),
    resource("campaigns", snapshot),
    resource("campaign_folders", snapshot),
    resource("campaign_feedback", snapshot),
    resource("campaign_reports", snapshot),
    resource("campaign_email_activity", polled),
    resource("campaign_recipients", polled),
    resource("campaign_unsubscribes", polled),
    resource("campaign_links", polled),
    resource("campaign_domain_performance", polled),
    resource("campaign_locations", polled),
    resource("campaign_product_activity", polled),
    resource("automations", snapshot),
    resource("automation_emails", snapshot),
    resource("automation_queue", snapshot),
    resource("automation_removed_subscribers", snapshot),
    resource("templates", snapshot),
    resource("template_folders", snapshot),
    resource("files", snapshot),
    resource("file_folders", snapshot),
    resource("landing_pages", snapshot),
    resource("landing_page_reports", snapshot),
    resource("surveys", snapshot),
    resource("survey_questions", snapshot),
    resource("survey_answers", snapshot),
    resource("sms_campaigns", snapshot),
    resource("verified_domains", snapshot),
    resource("stores", snapshot),
    resource("connected_sites", snapshot),
    resource("customers", snapshot),
    resource("products", snapshot),
    resource("product_variants", snapshot),
    resource("product_images", snapshot),
    resource("orders", snapshot),
    resource("order_lines", snapshot),
    resource("carts", snapshot),
    resource("cart_lines", snapshot),
    resource("promo_rules", snapshot),
    resource("promo_codes", snapshot),
  ],
});
