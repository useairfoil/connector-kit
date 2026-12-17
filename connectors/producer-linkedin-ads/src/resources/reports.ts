import type { Schema } from "effect";

import type { AnalyticsSpec } from "./analytics";

import {
  AccountAnalyticsSchema,
  AccountDemographicsSchema,
  CampaignAnalyticsSchema,
  CampaignConversionAnalyticsSchema,
  CampaignDeviceAnalyticsSchema,
  CampaignGroupAnalyticsSchema,
  CampaignPlacementAnalyticsSchema,
  conversionFields,
  CreativeAnalyticsSchema,
  deliveryFields,
  demographicFields,
  metricFields,
} from "../schemas/analytics";

const metrics = (fields: Schema.Struct.Fields) => Object.keys(fields);

const all = metrics(metricFields);

export const accountDaily: AnalyticsSpec<typeof AccountAnalyticsSchema.Type> = {
  name: "account_analytics_daily",
  rowSchema: AccountAnalyticsSchema,
  granularity: "DAILY",
  pivotSets: [["ACCOUNT"]],
  metrics: all,
  windowDays: 30,
  dimensions: () => ({}),
};

export const campaignGroupDaily: AnalyticsSpec<typeof CampaignGroupAnalyticsSchema.Type> = {
  name: "campaign_group_analytics_daily",
  rowSchema: CampaignGroupAnalyticsSchema,
  granularity: "DAILY",
  pivotSets: [["CAMPAIGN_GROUP"]],
  metrics: all,
  windowDays: 30,
  dimensions: (_, [campaignGroup = ""]) => ({ campaignGroup }),
};

export const campaignDaily: AnalyticsSpec<typeof CampaignAnalyticsSchema.Type> = {
  name: "campaign_analytics_daily",
  rowSchema: CampaignAnalyticsSchema,
  granularity: "DAILY",
  pivotSets: [["CAMPAIGN"]],
  metrics: all,
  windowDays: 30,
  dimensions: (_, [campaign = ""]) => ({ campaign }),
};

// An account can have 15,000 creatives, so creatives read a week at a time.
export const creativeDaily: AnalyticsSpec<typeof CreativeAnalyticsSchema.Type> = {
  name: "creative_analytics_daily",
  rowSchema: CreativeAnalyticsSchema,
  granularity: "DAILY",
  pivotSets: [["CREATIVE"]],
  metrics: all,
  windowDays: 7,
  dimensions: (_, [creative = ""]) => ({ creative }),
};

export const accountMonthly: AnalyticsSpec<typeof AccountAnalyticsSchema.Type> = {
  ...accountDaily,
  name: "account_analytics_monthly",
  granularity: "MONTHLY",
  windowDays: 365,
};

export const campaignMonthly: AnalyticsSpec<typeof CampaignAnalyticsSchema.Type> = {
  ...campaignDaily,
  name: "campaign_analytics_monthly",
  granularity: "MONTHLY",
  windowDays: 365,
};

export const campaignConversionDaily: AnalyticsSpec<typeof CampaignConversionAnalyticsSchema.Type> =
  {
    name: "campaign_conversion_analytics_daily",
    rowSchema: CampaignConversionAnalyticsSchema,
    granularity: "DAILY",
    pivotSets: [["CAMPAIGN", "CONVERSION"]],
    metrics: metrics(conversionFields),
    windowDays: 30,
    dimensions: (_, [campaign = "", conversion = ""]) => ({ campaign, conversion }),
  };

export const campaignDeviceDaily: AnalyticsSpec<typeof CampaignDeviceAnalyticsSchema.Type> = {
  name: "campaign_device_analytics_daily",
  rowSchema: CampaignDeviceAnalyticsSchema,
  granularity: "DAILY",
  pivotSets: [["CAMPAIGN", "IMPRESSION_DEVICE_TYPE"]],
  metrics: metrics(deliveryFields),
  windowDays: 30,
  dimensions: (_, [campaign = "", device = ""]) => ({ campaign, device }),
};

export const campaignPlacementDaily: AnalyticsSpec<typeof CampaignPlacementAnalyticsSchema.Type> = {
  name: "campaign_placement_analytics_daily",
  rowSchema: CampaignPlacementAnalyticsSchema,
  granularity: "DAILY",
  pivotSets: [["CAMPAIGN", "PLACEMENT_NAME"]],
  metrics: metrics(deliveryFields),
  windowDays: 30,
  dimensions: (_, [campaign = "", placement = ""]) => ({ campaign, placement }),
};

// LinkedIn suggests monthly for member pivots: daily values are thresholded
// more and don't add up.
const memberPivots = [
  "MEMBER_JOB_TITLE",
  "MEMBER_JOB_FUNCTION",
  "MEMBER_SENIORITY",
  "MEMBER_INDUSTRY",
  "MEMBER_COMPANY_SIZE",
  "MEMBER_COMPANY",
  "MEMBER_COUNTRY_V2",
  "MEMBER_REGION_V2",
];

export const accountDemographics: AnalyticsSpec<typeof AccountDemographicsSchema.Type> = {
  name: "account_demographics_monthly",
  rowSchema: AccountDemographicsSchema,
  granularity: "MONTHLY",
  pivotSets: memberPivots.map((pivot) => [pivot]),
  metrics: metrics(demographicFields),
  windowDays: 90,
  dimensions: ([pivot = ""], [value = ""]) => ({ pivot, value }),
};
