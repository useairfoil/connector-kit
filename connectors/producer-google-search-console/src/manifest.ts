import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const SearchConsoleConfigDef = Manifest.defineConfig({
  siteUrl: Manifest.string({
    runtimeKey: "GSC_SITE_URL",
    placeholder: "sc-domain:example.com",
    description:
      "Search Console property, such as `sc-domain:example.com` or `https://www.example.com/`.",
  }),
  clientEmail: Manifest.string({
    runtimeKey: "GSC_CLIENT_EMAIL",
    description: "`client_email` from the service account's JSON key.",
  }),
  privateKey: Manifest.secret({
    runtimeKey: "GSC_PRIVATE_KEY",
    description: "`private_key` from the service account's JSON key.",
    multiline: true,
  }),
  startDate: Manifest.optional(
    Manifest.date({
      runtimeKey: "GSC_START_DATE",
      description: "First day to backfill. Defaults to 16 months back, all Search Console keeps.",
    }),
  ),
  lookbackDays: Manifest.number({
    runtimeKey: "GSC_LOOKBACK_DAYS",
    description: "Days read again on each run, since recent days take a few days to be final.",
    integer: true,
    minimum: 1,
    default: 5,
  }),
});

export type SearchConsoleConfig = Manifest.ConfigValuesOf<typeof SearchConsoleConfigDef>;

const capabilities = ["backfill", "changes"] as const;

export const manifest = Manifest.define({
  name: "producer-google-search-console",
  title: "Google Search Console",
  config: SearchConsoleConfigDef.spec,
  resources: [
    {
      name: "site_totals",
      description: Iceberg.resolveDescription(tableSchemas.site_totals),
      capabilities,
    },
    {
      name: "pages",
      description: Iceberg.resolveDescription(tableSchemas.pages),
      capabilities,
    },
    {
      name: "queries",
      description: Iceberg.resolveDescription(tableSchemas.queries),
      capabilities,
    },
    {
      name: "search_appearance",
      description: Iceberg.resolveDescription(tableSchemas.search_appearance),
      capabilities,
    },
    {
      name: "sitemaps",
      description: Iceberg.resolveDescription(tableSchemas.sitemaps),
      capabilities,
    },
    {
      name: "url_inspections",
      description: Iceberg.resolveDescription(tableSchemas.url_inspections),
      capabilities,
    },
  ],
});
