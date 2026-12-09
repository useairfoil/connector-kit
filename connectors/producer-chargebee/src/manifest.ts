import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const ChargebeeConfigDef = Manifest.defineConfig({
  site: Manifest.string({
    runtimeKey: "CHARGEBEE_SITE",
    description: "Site name from the Chargebee URL, such as `acme` or `acme-test`.",
    placeholder: "acme",
  }),
  apiKey: Manifest.secret({
    runtimeKey: "CHARGEBEE_API_KEY",
    description:
      "Read-only API key, from Settings > Configure Chargebee > API Keys and Webhooks. Choose Read-Only Key > All.",
  }),
});

export type ChargebeeConfig = Manifest.ConfigValuesOf<typeof ChargebeeConfigDef>;

const resource = (name: string, capabilities: ReadonlyArray<"backfill" | "changes">) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const polled = ["backfill", "changes"] as const;
const snapshot = ["changes"] as const;

export const manifest = Manifest.define({
  name: "producer-chargebee",
  title: "Chargebee",
  config: ChargebeeConfigDef.spec,
  resources: [
    resource("customers", polled),
    resource("payment_sources", polled),
    resource("promotional_credits", polled),
    resource("comments", snapshot),
    resource("subscriptions", polled),
    resource("usages", polled),
    resource("unbilled_charges", snapshot),
    resource("gifts", snapshot),
    resource("omnichannel_subscriptions", polled),
    resource("invoices", polled),
    resource("credit_notes", polled),
    resource("einvoices", polled),
    resource("quotes", polled),
    resource("orders", polled),
    resource("transactions", polled),
    resource("disputes", snapshot),
    resource("payment_schedules", polled),
    resource("items", polled),
    resource("item_prices", polled),
    resource("item_families", polled),
    resource("price_variants", polled),
    resource("price_ramps", polled),
    resource("products", polled),
    resource("attached_items", snapshot),
    resource("differential_prices", snapshot),
    resource("features", snapshot),
    resource("item_entitlements", snapshot),
    resource("currencies", snapshot),
    resource("business_entities", snapshot),
    resource("plans", snapshot),
    resource("addons", snapshot),
    resource("coupons", snapshot),
    resource("coupon_sets", snapshot),
    resource("coupon_codes", snapshot),
    resource("events", polled),
  ],
});
