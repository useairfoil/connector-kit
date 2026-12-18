import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import {
  AccountAnalyticsSchema,
  AccountDemographicsSchema,
  CampaignAnalyticsSchema,
  CampaignConversionAnalyticsSchema,
  CampaignDeviceAnalyticsSchema,
  CampaignGroupAnalyticsSchema,
  CampaignPlacementAnalyticsSchema,
  CreativeAnalyticsSchema,
} from "../schemas/analytics";
import {
  AdAccountSchema,
  AdAccountUserSchema,
  AdSegmentSchema,
  CampaignGroupSchema,
  CampaignSchema,
  ConversionSchema,
  CreativeSchema,
  LeadFormResponseSchema,
  LeadFormSchema,
  PostSchema,
} from "../schemas/objects";
import { dayRows } from "./reports";
import { setupRows } from "./setup";
import { historyDays } from "./shared";

export const demo = Demo.define({
  name: "producer-linkedin-ads",
  setup: {
    tables: [
      Demo.table({ name: "ad_accounts", rowSchema: AdAccountSchema, version: "version" }),
      Demo.table({ name: "ad_account_users", rowSchema: AdAccountUserSchema, version: "version" }),
      Demo.table({ name: "campaign_groups", rowSchema: CampaignGroupSchema, version: "version" }),
      Demo.table({ name: "campaigns", rowSchema: CampaignSchema, version: "version" }),
      Demo.table({ name: "creatives", rowSchema: CreativeSchema, version: "version" }),
      Demo.table({ name: "posts", rowSchema: PostSchema, version: "version" }),
      Demo.table({ name: "conversions", rowSchema: ConversionSchema, version: "version" }),
      Demo.table({ name: "ad_segments", rowSchema: AdSegmentSchema, version: "version" }),
      Demo.table({ name: "lead_forms", rowSchema: LeadFormSchema, version: "version" }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({
        name: "lead_form_responses",
        rowSchema: LeadFormResponseSchema,
        version: "version",
      }),
      Demo.table({
        name: "account_analytics_daily",
        rowSchema: AccountAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "campaign_group_analytics_daily",
        rowSchema: CampaignGroupAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "campaign_analytics_daily",
        rowSchema: CampaignAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "creative_analytics_daily",
        rowSchema: CreativeAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "account_analytics_monthly",
        rowSchema: AccountAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "campaign_analytics_monthly",
        rowSchema: CampaignAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "campaign_conversion_analytics_daily",
        rowSchema: CampaignConversionAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "campaign_device_analytics_daily",
        rowSchema: CampaignDeviceAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "campaign_placement_analytics_daily",
        rowSchema: CampaignPlacementAnalyticsSchema,
        version: "version",
      }),
      Demo.table({
        name: "account_demographics_monthly",
        rowSchema: AccountDemographicsSchema,
        version: "version",
      }),
    ],
    rows: dayRows,
    groupsPerChunk: 30,
    count: historyDays,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
