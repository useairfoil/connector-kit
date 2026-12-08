import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, MergeFields, Optional, reportReadAt, Timestamp } from "./shared";

const campaignId = field(Schema.String, "Campaign in `campaigns`.");
const emailId = field(Schema.String, "Member in `list_members`, the MD5 of the lowercase email.");

export const EmailActivityItemSchema = Schema.Struct({
  campaign_id: campaignId,
  list_id: field(Schema.String, "Audience in `lists`."),
  email_id: emailId,
  email_address: field(Schema.String, "Email."),
  activity: Schema.Array(
    Schema.Struct({
      action: field(Schema.String, "Action: `open`, `click` or `bounce`."),
      type: field(Schema.optional(Schema.String), "Bounce type: `hard` or `soft`."),
      timestamp: field(Schema.DateFromString, "Time of the action."),
      url: field(Schema.optional(Schema.String), "Link clicked."),
      ip: field(Schema.optional(Schema.String), "IP of the action."),
    }),
  ),
});

export const EmailActivitySchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID, member ID, action, time and, for clicks, the link."),
  campaign_id: campaignId,
  list_id: field(Schema.String, "Audience in `lists`."),
  email_id: emailId,
  email_address: field(Schema.String, "Email."),
  action: field(Schema.String, "Action: `open`, `click` or `bounce`."),
  type: field(Schema.optional(Schema.String), "Bounce type: `hard` or `soft`."),
  timestamp: field(Schema.Date, "Time of the action. Actions never change."),
  url: field(Schema.optional(Schema.String), "Link clicked."),
  ip: field(Schema.optional(Schema.String), "IP of the action."),
})
  .annotate({ description: "Opens, clicks and bounces of each campaign recipient." })
  .pipe(Iceberg.identifier("key"));

export const RecipientFields = {
  email_id: emailId,
  email_address: field(Schema.String, "Email."),
  merge_fields: field(Schema.optional(MergeFields), "Merge field values by tag."),
  vip: field(Schema.Boolean, "Whether the contact is a VIP."),
  status: field(Schema.String, "Delivery: `sent`, `hard` or `soft` (bounces)."),
  open_count: field(Schema.Int, "Opens by this recipient."),
  last_open: field(Timestamp, "Time of the last open."),
  absplit_group: field(Optional(Schema.String), "A/B split group: `a`, `b` or `winner`."),
  gmt_offset: field(Optional(Schema.Int), "Timewarp time zone group."),
  campaign_id: campaignId,
  list_id: field(Schema.String, "Audience in `lists`."),
};

export const RecipientSchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID and member ID."),
  ...RecipientFields,
  readAt: reportReadAt,
})
  .annotate({ description: "Who each campaign was sent to." })
  .pipe(Iceberg.identifier("key"));

export const UnsubscribeFields = {
  email_id: emailId,
  email_address: field(Schema.String, "Email."),
  merge_fields: field(Schema.optional(MergeFields), "Merge field values by tag."),
  vip: field(Schema.Boolean, "Whether the contact is a VIP."),
  timestamp: field(Timestamp, "Time of the unsubscribe."),
  reason: field(Optional(Schema.String), "Reason given."),
  campaign_id: campaignId,
  list_id: field(Schema.String, "Audience in `lists`."),
};

export const UnsubscribeSchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID and member ID."),
  ...UnsubscribeFields,
  readAt: reportReadAt,
})
  .annotate({ description: "Contacts who unsubscribed from each campaign." })
  .pipe(Iceberg.identifier("key"));

export const LinkFields = {
  id: field(Schema.String, "Link ID."),
  url: field(Schema.String, "Link."),
  total_clicks: field(Schema.Int, "Clicks."),
  click_percentage: field(Schema.Finite, "Share of the campaign's clicks."),
  unique_clicks: field(Schema.Int, "Unique clicks."),
  unique_click_percentage: field(Schema.Finite, "Share of the campaign's unique clicks."),
  last_click: field(Timestamp, "Time of the last click."),
  ab_split: field(Schema.optional(Json), "Clicks by group for old A/B split campaigns, as JSON."),
  campaign_id: campaignId,
};

export const LinkSchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID and link ID."),
  ...LinkFields,
  readAt: reportReadAt,
})
  .annotate({ description: "Clicks on each link of each campaign." })
  .pipe(Iceberg.identifier("key"));

export const DomainPerformanceFields = {
  domain: field(Schema.String, "Email domain, such as `gmail.com`."),
  emails_sent: field(Schema.Int, "Emails sent."),
  bounces: field(Schema.Int, "Bounces."),
  opens: field(Schema.Int, "Opens."),
  clicks: field(Schema.Int, "Clicks."),
  unsubs: field(Schema.Int, "Unsubscribes."),
  delivered: field(Schema.Int, "Deliveries."),
  emails_pct: field(Schema.Finite, "Share of emails."),
  bounces_pct: field(Schema.Finite, "Share of bounces."),
  opens_pct: field(Schema.Finite, "Share of opens."),
  clicks_pct: field(Schema.Finite, "Share of clicks."),
  unsubs_pct: field(Schema.Finite, "Share of unsubscribes."),
};

export const DomainPerformanceSchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID and domain."),
  campaign_id: campaignId,
  ...DomainPerformanceFields,
  readAt: reportReadAt,
})
  .annotate({ description: "Results of each campaign by email domain." })
  .pipe(Iceberg.identifier("key"));

export const CampaignLocationFields = {
  country_code: field(Schema.String, "Two-letter country code."),
  region: field(Schema.String, "Region code. Empty for the rest of the country."),
  region_name: field(Schema.String, "Region name."),
  opens: field(Schema.Int, "Unique opens."),
  proxy_excluded_opens: field(Schema.optional(Schema.Int), "Unique opens without proxy opens."),
};

export const CampaignLocationSchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID, country code and region."),
  campaign_id: campaignId,
  ...CampaignLocationFields,
  readAt: reportReadAt,
})
  .annotate({ description: "Opens of each campaign by region." })
  .pipe(Iceberg.identifier("key"));

export const ProductActivityFields = {
  title: field(Schema.String, "Product title."),
  sku: field(Schema.String, "SKU."),
  image_url: field(Optional(Schema.String), "Image link."),
  total_revenue: field(Schema.Finite, "Revenue."),
  total_purchased: field(Schema.Finite, "Units bought."),
  currency_code: field(Optional(Schema.String), "Currency."),
  recommendation_total: field(Schema.optional(Schema.Int), "Times recommended."),
  recommendation_purchased: field(Schema.optional(Schema.Int), "Recommended units bought."),
};

export const ProductActivitySchema = Schema.Struct({
  key: field(Schema.String, "Campaign ID and SKU."),
  campaign_id: campaignId,
  ...ProductActivityFields,
  readAt: reportReadAt,
})
  .annotate({ description: "Products bought from each campaign." })
  .pipe(Iceberg.identifier("key"));
