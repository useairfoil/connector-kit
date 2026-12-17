import type { Schema } from "effect";

import {
  AccountAnalyticsSchema,
  AccountDemographicsSchema,
  CampaignAnalyticsSchema,
  CampaignConversionAnalyticsSchema,
  CampaignDeviceAnalyticsSchema,
  CampaignGroupAnalyticsSchema,
  CampaignPlacementAnalyticsSchema,
  CreativeAnalyticsSchema,
} from "./schemas/analytics";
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
} from "./schemas/objects";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  ad_accounts: AdAccountSchema,
  ad_account_users: AdAccountUserSchema,
  campaign_groups: CampaignGroupSchema,
  campaigns: CampaignSchema,
  creatives: CreativeSchema,
  posts: PostSchema,
  conversions: ConversionSchema,
  ad_segments: AdSegmentSchema,
  lead_forms: LeadFormSchema,
  lead_form_responses: LeadFormResponseSchema,
  account_analytics_daily: AccountAnalyticsSchema,
  campaign_group_analytics_daily: CampaignGroupAnalyticsSchema,
  campaign_analytics_daily: CampaignAnalyticsSchema,
  creative_analytics_daily: CreativeAnalyticsSchema,
  account_analytics_monthly: AccountAnalyticsSchema,
  campaign_analytics_monthly: CampaignAnalyticsSchema,
  campaign_conversion_analytics_daily: CampaignConversionAnalyticsSchema,
  campaign_device_analytics_daily: CampaignDeviceAnalyticsSchema,
  campaign_placement_analytics_daily: CampaignPlacementAnalyticsSchema,
  account_demographics_monthly: AccountDemographicsSchema,
};
