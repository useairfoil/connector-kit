import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema, SchemaTransformation, Struct } from "effect";

import { field, long, version } from "./shared";

/** Cost and value come as decimal strings, averages as numbers. Stored as a double. */
const amount = (description: string) =>
  field(
    Schema.optional(
      Schema.Union([Schema.Finite, Schema.String]).pipe(
        Schema.decodeTo(
          Schema.Finite,
          SchemaTransformation.transform({
            decode: (value) => Number(value),
            encode: (value) => value,
          }),
        ),
      ),
    ),
    description,
  );

export const metricFields = {
  impressions: long("Times the ad was shown."),
  clicks: long("Chargeable clicks."),
  landingPageClicks: long("Clicks to the landing page."),
  costInLocalCurrency: amount("Spend in the account currency."),
  costInUsd: amount("Spend in US dollars."),
  totalEngagements: long("Clicks, reactions, comments, shares and follows."),
  reactions: long("Reactions."),
  comments: long("Comments."),
  shares: long("Shares."),
  follows: long("Company page follows."),
  otherEngagements: long("Other clicks on the ad."),
  companyPageClicks: long("Clicks to the company page."),
  actionClicks: long("Clicks on the call-to-action button, for Message Ads."),
  adUnitClicks: long("Clicks on the ad unit, for Message Ads."),
  textUrlClicks: long("Clicks on links in the text, for Message Ads."),
  oneClickLeads: long("Leads from Lead Gen Forms."),
  oneClickLeadFormOpens: long("Lead Gen Form opens."),
  qualifiedLeads: long("Leads marked qualified from a linked CRM."),
  externalWebsiteConversions: long("Website conversions, after a click or a view."),
  externalWebsitePostClickConversions: long("Website conversions after a click."),
  externalWebsitePostViewConversions: long("Website conversions after a view."),
  conversionValueInLocalCurrency: amount("Value of the conversions, in the account currency."),
  videoViews: long("Video views."),
  videoStarts: long("Video starts."),
  videoFirstQuartileCompletions: long("Videos watched to 25%."),
  videoMidpointCompletions: long("Videos watched to 50%."),
  videoThirdQuartileCompletions: long("Videos watched to 75%."),
  videoCompletions: long("Videos watched to the end."),
  videoWatchTime: long("Video watch time, in milliseconds."),
  sends: long("Message Ads sent."),
  opens: long("Message Ads opened."),
  viralImpressions: long("Impressions from shares of the ad."),
  viralClicks: long("Clicks from shares of the ad."),
  approximateMemberReach: long("Rough number of members reached. Doesn't add up across rows."),
  averageDwellTime: amount("Average seconds the ad was on screen."),
  jobApplications: long("Job applications."),
  jobApplyClicks: long("Clicks to apply for a job."),
  registrations: long("Event registrations."),
  memberFollows: long("Member follows."),
  appointmentsScheduled: long("Appointments booked."),
};

/** Metrics that work with every pivot, including device and member pivots. */
export const deliveryFields = Struct.pick(metricFields, [
  "impressions",
  "clicks",
  "landingPageClicks",
  "costInLocalCurrency",
  "costInUsd",
  "totalEngagements",
  "reactions",
  "comments",
  "shares",
  "follows",
  "oneClickLeads",
  "oneClickLeadFormOpens",
  "videoViews",
  "videoCompletions",
  "sends",
  "opens",
]);

/** Member pivots also allow conversions, but not reach or conversion value. */
export const demographicFields = {
  ...deliveryFields,
  ...Struct.pick(metricFields, ["externalWebsiteConversions"]),
};

export const conversionFields = Struct.pick(metricFields, [
  "externalWebsiteConversions",
  "externalWebsitePostClickConversions",
  "externalWebsitePostViewConversions",
  "conversionValueInLocalCurrency",
]);

const DaySchema = Schema.Struct({ year: Schema.Int, month: Schema.Int, day: Schema.Int });

/** One `adAnalytics` element. Metrics are read by the caller's schema. */
export const ElementSchema = Schema.Struct({
  pivotValues: Schema.Array(Schema.String),
  dateRange: Schema.Struct({ start: DaySchema }),
});

const dimension = (description: string) => field(Schema.String, description);

const analyticsSchema = <
  const D extends Schema.Struct.Fields,
  const M extends Schema.Struct.Fields,
>(
  description: string,
  dimensions: D,
  metrics: M,
) =>
  Schema.Struct({
    id: field(Schema.String, "Ad account ID, the pivot values and the day, joined with `|`."),
    version,
    account: dimension("Ad account URN."),
    date: field(Schema.String, "Day, `YYYY-MM-DD` in UTC. Monthly tables use the first day."),
    ...dimensions,
    ...metrics,
  }).annotate({ description });

const campaign = dimension("Campaign URN.");

export const AccountAnalyticsSchema = analyticsSchema(
  "Performance per ad account.",
  {},
  metricFields,
).pipe(Iceberg.identifier("id"));

export const CampaignGroupAnalyticsSchema = analyticsSchema(
  "Performance per campaign group.",
  { campaignGroup: dimension("Campaign group URN.") },
  metricFields,
).pipe(Iceberg.identifier("id"));

export const CampaignAnalyticsSchema = analyticsSchema(
  "Performance per campaign.",
  { campaign },
  metricFields,
).pipe(Iceberg.identifier("id"));

export const CreativeAnalyticsSchema = analyticsSchema(
  "Performance per creative.",
  { creative: dimension("Creative URN.") },
  metricFields,
).pipe(Iceberg.identifier("id"));

export const CampaignConversionAnalyticsSchema = analyticsSchema(
  "Conversions per campaign, per conversion rule.",
  { campaign, conversion: dimension("Conversion URN. See `conversions`.") },
  conversionFields,
).pipe(Iceberg.identifier("id"));

export const CampaignDeviceAnalyticsSchema = analyticsSchema(
  "Performance per campaign, per device type.",
  { campaign, device: dimension("Device type, such as MOBILE or DESKTOP.") },
  deliveryFields,
).pipe(Iceberg.identifier("id"));

export const CampaignPlacementAnalyticsSchema = analyticsSchema(
  "Performance per campaign, per placement: the LinkedIn feed or the Audience Network.",
  { campaign, placement: dimension("Placement, such as `on-site` or `off-site`.") },
  deliveryFields,
).pipe(Iceberg.identifier("id"));

export const AccountDemographicsSchema = analyticsSchema(
  "Monthly performance per ad account by member job, company and location. Values are rounded and only the top ones are kept, so totals don't match the other tables.",
  {
    pivot: field(Schema.String, "MEMBER_JOB_TITLE, MEMBER_COMPANY, MEMBER_COUNTRY_V2 and others."),
    value: dimension("Value URN, such as `urn:li:title:9`."),
    valueName: field(Schema.optional(Schema.String), "Name of the value, such as a job title."),
  },
  demographicFields,
).pipe(Iceberg.identifier("id"));
