import { Duration } from "effect";

import type {
  AccountAnalyticsSchema,
  AccountDemographicsSchema,
  CampaignAnalyticsSchema,
  CampaignConversionAnalyticsSchema,
  CampaignDeviceAnalyticsSchema,
  CampaignGroupAnalyticsSchema,
  CampaignPlacementAnalyticsSchema,
  CreativeAnalyticsSchema,
} from "../schemas/analytics";
import type { LeadFormResponse } from "../schemas/objects";

export const day = Duration.toMillis(Duration.days(1));

// The connector reads 2 years of reports by default, so the demo stops there.
export const historyDays = 730;

export const account = {
  id: "508123456",
  urn: "urn:li:sponsoredAccount:508123456",
  name: "Acme Analytics",
  currency: "USD",
  organization: "urn:li:organization:10450213",
};

// [name, objective]
export const groups = [
  ["Brand awareness", "BRAND_AWARENESS"],
  ["Pipeline - Lead gen", "LEAD_GENERATION"],
  ["Website traffic", "WEBSITE_VISIT"],
] as const;

// [group, name, objective, daily budget in USD, days since it started,
// days since it stopped (0 = running)]
export const campaigns = [
  [0, "Thought leadership - Video", "VIDEO_VIEWS", 120, historyDays, 0],
  [0, "Brand - Single image", "BRAND_AWARENESS", 80, 500, 0],
  [1, "Demo request - Lead Gen Form", "LEAD_GENERATION", 250, 600, 0],
  [1, "Ebook - Data teams guide", "LEAD_GENERATION", 150, 300, 60],
  [2, "Pricing page - Retargeting", "WEBSITE_VISITS", 90, 400, 0],
  [2, "Product launch", "WEBSITE_VISITS", 200, 150, 90],
] as const;

export const creativesPerCampaign = 2;

export const groupUrn = (g: number) => `urn:li:sponsoredCampaignGroup:61234560${g}`;
export const campaignUrn = (c: number) => `urn:li:sponsoredCampaign:34567890${c}`;
export const creativeUrn = (c: number, k: number) => `urn:li:sponsoredCreative:23456789${c}${k}`;
export const postUrn = (c: number, k: number) => `urn:li:share:72710000000000${c}${k}0`;

// [name, type]
export const conversions = [
  ["Demo booked", "LEAD"],
  ["Free trial started", "SIGN_UP"],
  ["Pricing page visit", "KEY_PAGE_VIEW"],
] as const;

export const conversionUrn = (r: number) => `urn:lla:llaPartnerConversion:1204${r}`;

export const leadFormUrn = "urn:li:leadGenForm:7012345";

export const devices = [
  ["MOBILE_APP", 52],
  ["MOBILE_WEB", 14],
  ["DESKTOP_WEB", 34],
] as const;

export const placements = [
  ["on-site", 88],
  ["off-site", 12],
] as const;

// [pivot, [value URN, name, weight]]
export const members = [
  [
    "MEMBER_JOB_TITLE",
    [
      ["urn:li:title:9", "Software Engineer", 30],
      ["urn:li:title:1586", "Data Engineer", 22],
      ["urn:li:title:3172", "Head of Data", 12],
    ],
  ],
  [
    "MEMBER_JOB_FUNCTION",
    [
      ["urn:li:function:8", "Engineering", 55],
      ["urn:li:function:13", "Information Technology", 25],
    ],
  ],
  [
    "MEMBER_SENIORITY",
    [
      ["urn:li:seniority:4", "Senior", 45],
      ["urn:li:seniority:6", "Manager", 25],
      ["urn:li:seniority:7", "Director", 12],
    ],
  ],
  [
    "MEMBER_INDUSTRY",
    [
      ["urn:li:industry:4", "Software Development", 50],
      ["urn:li:industry:43", "Financial Services", 18],
    ],
  ],
  [
    "MEMBER_COMPANY_SIZE",
    [
      ["urn:li:staffCountRange:(51,200)", "51-200 employees", 30],
      ["urn:li:staffCountRange:(201,500)", "201-500 employees", 28],
      ["urn:li:staffCountRange:(1001,5000)", "1,001-5,000 employees", 20],
    ],
  ],
  [
    "MEMBER_COMPANY",
    [
      ["urn:li:organization:10450301", "Northwind Traders", 4],
      ["urn:li:organization:10450302", "Contoso", 3],
    ],
  ],
  [
    "MEMBER_COUNTRY_V2",
    [
      ["urn:li:geo:103644278", "United States", 60],
      ["urn:li:geo:101165590", "United Kingdom", 15],
      ["urn:li:geo:101282230", "Germany", 10],
    ],
  ],
  [
    "MEMBER_REGION_V2",
    [
      ["urn:li:geo:90000084", "San Francisco Bay Area", 18],
      ["urn:li:geo:90009496", "Greater London", 12],
    ],
  ],
] as const;

/** Splits a total by weights into whole numbers that add up to it. */
export const split = (total: number, weights: ReadonlyArray<number>) => {
  const sum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((weight) => Math.floor((total * weight) / sum));
  parts[0] = (parts[0] ?? 0) + total - parts.reduce((a, b) => a + b, 0);
  return parts;
};

export type Runs = ReadonlyArray<{
  readonly campaign: number;
  readonly started: Date;
  readonly stopped: Date | undefined;
}>;

export const runs = (now: Date): Runs =>
  campaigns.map(([, , , , startedDaysAgo, stoppedDaysAgo], campaign) => ({
    campaign,
    started: new Date(now.getTime() - startedDaysAgo * day),
    stopped: stoppedDaysAgo > 0 ? new Date(now.getTime() - stoppedDaysAgo * day) : undefined,
  }));

export type Rows = {
  readonly account_analytics_daily: Array<typeof AccountAnalyticsSchema.Type>;
  readonly campaign_group_analytics_daily: Array<typeof CampaignGroupAnalyticsSchema.Type>;
  readonly campaign_analytics_daily: Array<typeof CampaignAnalyticsSchema.Type>;
  readonly creative_analytics_daily: Array<typeof CreativeAnalyticsSchema.Type>;
  readonly account_analytics_monthly: Array<typeof AccountAnalyticsSchema.Type>;
  readonly campaign_analytics_monthly: Array<typeof CampaignAnalyticsSchema.Type>;
  readonly campaign_conversion_analytics_daily: Array<
    typeof CampaignConversionAnalyticsSchema.Type
  >;
  readonly campaign_device_analytics_daily: Array<typeof CampaignDeviceAnalyticsSchema.Type>;
  readonly campaign_placement_analytics_daily: Array<typeof CampaignPlacementAnalyticsSchema.Type>;
  readonly account_demographics_monthly: Array<typeof AccountDemographicsSchema.Type>;
  readonly lead_form_responses: Array<LeadFormResponse>;
};
