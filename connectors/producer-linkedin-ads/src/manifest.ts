import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const LinkedInAdsConfigDef = Manifest.defineConfig({
  clientId: Manifest.string({
    runtimeKey: "LINKEDIN_ADS_CLIENT_ID",
    description: "Client ID of the LinkedIn app with the Advertising API product.",
  }),
  clientSecret: Manifest.secret({
    runtimeKey: "LINKEDIN_ADS_CLIENT_SECRET",
    description: "Client secret of the LinkedIn app.",
  }),
  refreshToken: Manifest.secret({
    runtimeKey: "LINKEDIN_ADS_REFRESH_TOKEN",
    description:
      "Refresh token of a member with a role on the ad accounts. It expires a year after sign-in.",
  }),
  adAccountIds: Manifest.optional(
    Manifest.string({
      runtimeKey: "LINKEDIN_ADS_ACCOUNT_IDS",
      label: "Ad account IDs",
      description: "Comma-separated ad account IDs. Leave empty to read every account you can see.",
      placeholder: "502840441,511183580",
    }),
  ),
  startDate: Manifest.optional(
    Manifest.date({
      runtimeKey: "LINKEDIN_ADS_START_DATE",
      description: "First day of reports to backfill. Defaults to 2 years back.",
    }),
  ),
  lookbackDays: Manifest.number({
    runtimeKey: "LINKEDIN_ADS_LOOKBACK_DAYS",
    description: "Report days read again on each run, since conversions arrive late.",
    integer: true,
    minimum: 1,
    default: 30,
  }),
});

export type LinkedInAdsConfig = Manifest.ConfigValuesOf<typeof LinkedInAdsConfigDef>;

const capabilities = ["backfill", "changes"] as const;

export const manifest = Manifest.define({
  name: "producer-linkedin-ads",
  title: "LinkedIn Ads",
  config: LinkedInAdsConfigDef.spec,
  resources: Object.entries(tableSchemas).map(([name, schema]) => ({
    name,
    description: Iceberg.resolveDescription(schema),
    capabilities,
  })),
});
