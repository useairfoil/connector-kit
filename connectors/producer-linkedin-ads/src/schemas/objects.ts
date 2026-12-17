import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { auditStamps, flag, json, long, money, field, text, texts, time, version } from "./shared";

// Each table shares its fields with the API shape. Rows keep LinkedIn's names
// and nesting. Keys and links are URNs, the same as report pivot values.

const key = (description: string) => field(Schema.String, description);

const runSchedule = field(
  Schema.optional(Schema.Struct({ start: time("Start."), end: time("End. Empty runs on.") })),
  "When it runs.",
);

const servingStatuses = texts("Why it is or isn't serving, such as RUNNABLE or BILLING_HOLD.");

const adAccountFields = {
  name: field(Schema.String, "Account name."),
  currency: text("Account currency, such as USD."),
  status: text("ACTIVE, CANCELED, DRAFT, PENDING_DELETION or REMOVED."),
  type: text("BUSINESS or ENTERPRISE."),
  test: flag("Whether it is a test account. Test accounts never serve ads."),
  reference: text("Company page or member that owns the account, as a URN."),
  servingStatuses,
  notifiedOnCampaignOptimization: flag("Email on campaign optimization."),
  notifiedOnCreativeApproval: flag("Email on creative approval."),
  notifiedOnCreativeRejection: flag("Email on creative rejection."),
  notifiedOnEndOfCampaign: flag("Email when a campaign ends."),
  notifiedOnNewFeaturesEnabled: flag("Email on new features."),
  totalBudget: money("Account total budget."),
  productType: text("MARKETING_SOLUTIONS, TALENT_SOLUTIONS or LINKEDIN_ON_LINKEDIN."),
  billingReference: text("Billing entity, for enterprise accounts."),
  changeAuditStamps: auditStamps,
};

export const AdAccountApiSchema = Schema.Struct({ id: Schema.Number, ...adAccountFields });

export const AdAccountSchema = Schema.Struct({
  id: key("Ad account URN, `urn:li:sponsoredAccount:{id}`."),
  version,
  ...adAccountFields,
})
  .annotate({ description: "LinkedIn ad accounts." })
  .pipe(Iceberg.identifier("id"));

export type AdAccount = Schema.Schema.Type<typeof AdAccountSchema>;

const adAccountUserFields = {
  account: field(Schema.String, "Ad account URN."),
  user: field(Schema.String, "Member URN, `urn:li:person:{id}`. No name or email."),
  role: text(
    "VIEWER, CREATIVE_MANAGER, CAMPAIGN_MANAGER, ACCOUNT_MANAGER or ACCOUNT_BILLING_ADMIN.",
  ),
  changeAuditStamps: auditStamps,
};

export const AdAccountUserApiSchema = Schema.Struct(adAccountUserFields);

export const AdAccountUserSchema = Schema.Struct({
  id: key("`{account URN}:{member URN}`."),
  version,
  ...adAccountUserFields,
})
  .annotate({ description: "Members with a role on each ad account." })
  .pipe(Iceberg.identifier("id"));

export type AdAccountUser = Schema.Schema.Type<typeof AdAccountUserSchema>;

const campaignGroupFields = {
  account: field(Schema.String, "Ad account URN."),
  name: field(Schema.String, "Campaign group name."),
  status: text("ACTIVE, PAUSED, ARCHIVED, CANCELED, DRAFT, PENDING_DELETION or REMOVED."),
  test: flag("Whether it is in a test account."),
  backfilled: flag("Whether LinkedIn made it for campaigns that had no group."),
  runSchedule,
  totalBudget: money("Total budget."),
  dailyBudget: json("Daily budget, with dynamic budget optimization."),
  servingStatuses,
  objectiveType: text("Objective, such as LEAD_GENERATION."),
  allowedCampaignTypes: texts("Campaign types allowed, for enterprise accounts."),
  budgetOptimization: field(
    Schema.optional(
      Schema.Struct({
        bidStrategy: text("MAXIMUM_DELIVERY, MANUAL or COST_CAP."),
        budgetOptimizationStrategy: text("DYNAMIC when budgets move between campaigns."),
      }),
    ),
    "Campaign group budget optimization.",
  ),
  buyingType: text("AUCTION or RESERVATION."),
  changeAuditStamps: auditStamps,
};

export const CampaignGroupApiSchema = Schema.Struct({ id: Schema.Number, ...campaignGroupFields });

export const CampaignGroupSchema = Schema.Struct({
  id: key("Campaign group URN, `urn:li:sponsoredCampaignGroup:{id}`."),
  version,
  ...campaignGroupFields,
})
  .annotate({ description: "LinkedIn campaign groups." })
  .pipe(Iceberg.identifier("id"));

export type CampaignGroup = Schema.Schema.Type<typeof CampaignGroupSchema>;

const campaignFields = {
  account: field(Schema.String, "Ad account URN."),
  campaignGroup: field(Schema.String, "Campaign group URN."),
  name: field(Schema.String, "Campaign name."),
  status: text(
    "ACTIVE, PAUSED, ARCHIVED, COMPLETED, CANCELED, DRAFT, PENDING_DELETION or REMOVED.",
  ),
  type: text("TEXT_AD, SPONSORED_UPDATES, SPONSORED_INMAILS or DYNAMIC."),
  format: text("Ad format, such as SINGLE_VIDEO."),
  objectiveType: text("Objective, such as WEBSITE_VISITS."),
  costType: text("CPM, CPC or CPV."),
  optimizationTargetType: text("What bidding optimizes for."),
  creativeSelection: text("ROUND_ROBIN or OPTIMIZED."),
  pacingStrategy: text("LIFETIME or ACCELERATED."),
  politicalIntent: text("POLITICAL or NOT_POLITICAL."),
  test: flag("Whether it is in a test account."),
  offsiteDeliveryEnabled: flag("Whether it also runs on the LinkedIn Audience Network."),
  audienceExpansionEnabled: flag("Whether LinkedIn widens the audience."),
  connectedTelevisionOnly: flag("Whether it only runs on connected TV."),
  locale: field(
    Schema.optional(Schema.Struct({ country: text("Country."), language: text("Language.") })),
    "Targeted locale.",
  ),
  dailyBudget: money("Daily budget."),
  totalBudget: money("Total budget."),
  unitCost: field(
    Schema.optional(
      Schema.Struct({
        amount: field(Schema.String, "Amount, as a decimal string."),
        currencyCode: text("Currency, such as USD."),
      }),
    ),
    "Bid amount.",
  ),
  runSchedule,
  servingStatuses,
  associatedEntity: text("Company page, member or other entity the ads promote, as a URN."),
  targetingCriteria: json("Who it targets, as LinkedIn's include and exclude criteria."),
  offsitePreferences: json("Audience Network categories and publishers to include or exclude."),
  optimizationPreference: json("Frequency optimization."),
  changeAuditStamps: auditStamps,
};

export const CampaignApiSchema = Schema.Struct({ id: Schema.Number, ...campaignFields });

export const CampaignSchema = Schema.Struct({
  id: key("Campaign URN, `urn:li:sponsoredCampaign:{id}`."),
  version,
  ...campaignFields,
})
  .annotate({ description: "LinkedIn campaigns." })
  .pipe(Iceberg.identifier("id"));

export type Campaign = Schema.Schema.Type<typeof CampaignSchema>;

const creativeFields = {
  account: field(Schema.String, "Ad account URN."),
  campaign: field(Schema.String, "Campaign URN."),
  name: text("Name set by the advertiser."),
  intendedStatus: text("ACTIVE, PAUSED, DRAFT, ARCHIVED, CANCELED, PENDING_DELETION or REMOVED."),
  isServing: flag("Whether it is serving now."),
  isTest: flag("Whether it is in a test account."),
  servingHoldReasons: texts("Why it isn't serving, such as UNDER_REVIEW."),
  review: field(
    Schema.optional(
      Schema.Struct({
        status: text("PENDING, APPROVED, REJECTED or NEEDS_REVIEW."),
        rejectionReasons: json("Why it was rejected."),
      }),
    ),
    "Ad review. Empty for drafts.",
  ),
  leadgenCallToAction: field(
    Schema.optional(
      Schema.Struct({ destination: text("Lead form URN."), label: text("Button label.") }),
    ),
    "Lead form button.",
  ),
  createdAt: time("When it was created."),
  createdBy: text("Member who created it, as a URN."),
  lastModifiedAt: time("When it last changed."),
  lastModifiedBy: text("Member who last changed it, as a URN."),
};

export const CreativeApiSchema = Schema.Struct({
  id: Schema.String,
  content: Schema.optional(Schema.Unknown),
  ...creativeFields,
});

export const CreativeSchema = Schema.Struct({
  id: key("Creative URN, `urn:li:sponsoredCreative:{id}`."),
  version,
  ...creativeFields,
  contentReference: text("Post or InMail content the ad shows, as a URN. See `posts`."),
  content: text("The ad content as LinkedIn sends it, as JSON."),
})
  .annotate({ description: "LinkedIn ads (creatives)." })
  .pipe(Iceberg.identifier("id"));

export type Creative = Schema.Schema.Type<typeof CreativeSchema>;

const conversionFields = {
  account: field(Schema.String, "Ad account URN."),
  name: field(Schema.String, "Conversion name."),
  type: text("Conversion type, such as LEAD or PURCHASE."),
  enabled: flag("Whether it is counting."),
  attributionType: text("LAST_TOUCH_BY_CAMPAIGN or LAST_TOUCH_BY_CONVERSION."),
  postClickAttributionWindowSize: long("Days after a click a conversion counts."),
  viewThroughAttributionWindowSize: long("Days after a view a conversion counts."),
  value: money("Value of one conversion."),
  valueType: text("DYNAMIC, FIXED or NO_VALUE."),
  urlMatchRuleExpression: json("URL rules that count a conversion."),
  campaigns: texts("Campaign URNs it is linked to."),
  created: time("When it was created."),
  lastModified: time("When it last changed."),
  lastCallbackAt: time("Last conversion received."),
  latestFirstPartyCallbackAt: time("Last conversion received from the Conversions API."),
};

export const ConversionApiSchema = Schema.Struct({ id: Schema.Number, ...conversionFields });

export const ConversionSchema = Schema.Struct({
  id: key("Conversion URN, `urn:lla:llaPartnerConversion:{id}`, as in report pivots."),
  version,
  ...conversionFields,
})
  .annotate({ description: "Conversion tracking rules." })
  .pipe(Iceberg.identifier("id"));

export type Conversion = Schema.Schema.Type<typeof ConversionSchema>;

const auditTime = (description: string) =>
  field(Schema.optional(Schema.Struct({ time: time("Time.") })), description);

const adSegmentFields = {
  account: text("Ad account URN."),
  name: field(Schema.String, "Audience name."),
  description: text("Description."),
  status: text("BUILDING, READY, UPDATING, FAILED, ARCHIVED, EXPIRED and others."),
  type: text("BULK, RETARGETING, MARKET_AUTOMATION or BUSINESS_OBJECTIVE_BASED_AUDIENCE."),
  approximateMemberCount: long("Rough number of members."),
  created: auditTime("When it was created."),
  lastModified: auditTime("When it last changed."),
};

export const AdSegmentApiSchema = Schema.Struct({ id: Schema.Number, ...adSegmentFields });

export const AdSegmentSchema = Schema.Struct({
  id: key("Audience URN, `urn:li:adSegment:{id}`."),
  version,
  ...adSegmentFields,
})
  .annotate({ description: "Matched audiences an ad account can target." })
  .pipe(Iceberg.identifier("id"));

export type AdSegment = Schema.Schema.Type<typeof AdSegmentSchema>;

const owner = field(
  Schema.Struct({
    sponsoredAccount: text("Ad account URN."),
    organization: text("Company page URN."),
  }),
  "Owner of the form.",
);

const leadFormFields = {
  owner,
  name: field(Schema.String, "Form name."),
  state: text("DRAFT, PUBLISHED or ARCHIVED."),
  versionId: long("Current form version."),
  creationLocale: field(
    Schema.optional(Schema.Struct({ country: text("Country."), language: text("Language.") })),
    "Form language.",
  ),
  content: json("Headline, questions, legal text and thank-you page."),
  hiddenFields: json("Hidden fields sent with each lead."),
  reviewInfo: json("Review status."),
  created: time("When it was created."),
  lastModified: time("When it last changed."),
};

export const LeadFormApiSchema = Schema.Struct({ id: Schema.Number, ...leadFormFields });

export const LeadFormSchema = Schema.Struct({
  id: key("Form URN, `urn:li:leadGenForm:{id}`."),
  version,
  ...leadFormFields,
})
  .annotate({ description: "Lead Gen Forms of each ad account." })
  .pipe(Iceberg.identifier("id"));

export type LeadForm = Schema.Schema.Type<typeof LeadFormSchema>;

const leadFormResponseFields = {
  owner,
  leadType: text("SPONSORED for ad leads."),
  versionedLeadGenFormUrn: text("Form and version the lead filled in."),
  leadMetadata: field(
    Schema.optional(
      Schema.Struct({
        sponsoredLeadMetadata: field(
          Schema.optional(Schema.Struct({ campaign: text("Campaign URN.") })),
          "Ad the lead came from.",
        ),
      }),
    ),
    "Where the lead came from.",
  ),
  associatedEntity: json("Creative or other entity the lead came from."),
  submitter: text("Member URN. Empty for guest leads."),
  submittedAt: time("When the form was sent."),
  testLead: flag("Whether it is a test lead."),
  formResponse: json("Answers by question ID, and consent answers. Holds personal data."),
};

export const LeadFormResponseApiSchema = Schema.Struct({
  id: Schema.String,
  ...leadFormResponseFields,
});

export const LeadFormResponseSchema = Schema.Struct({
  id: key("Lead ID."),
  version,
  ...leadFormResponseFields,
})
  .annotate({ description: "Leads from Lead Gen Form ads." })
  .pipe(Iceberg.identifier("id"));

export type LeadFormResponse = Schema.Schema.Type<typeof LeadFormResponseSchema>;

const postFields = {
  author: text("Company page or member that posted it, as a URN."),
  commentary: text("Post text, the ad's introduction."),
  content: json("Media, article, carousel or other content."),
  contentLandingPage: text("Landing page URL."),
  contentCallToActionLabel: text("Button label, such as LEARN_MORE."),
  visibility: text("PUBLIC, CONNECTIONS, LOGGED_IN or CONTAINER."),
  lifecycleState: text("PUBLISHED, DRAFT and others."),
  distribution: field(
    Schema.optional(
      Schema.Struct({ feedDistribution: text("MAIN_FEED, or NONE for ad-only posts.") }),
    ),
    "Where it shows.",
  ),
  adContext: field(
    Schema.optional(
      Schema.Struct({
        dscAdAccount: text("Ad account URN of an ad-only post."),
        dscAdType: text("VIDEO, STANDARD, CAROUSEL and others."),
        dscName: text("Name of the ad-only post."),
        dscStatus: text("ACTIVE or ARCHIVED."),
        isDsc: flag("Whether it is an ad-only post."),
      }),
    ),
    "Ad details.",
  ),
  isReshareDisabledByAuthor: flag("Whether resharing is off."),
  createdAt: time("When it was created."),
  lastModifiedAt: time("When it last changed."),
  publishedAt: time("When it was published."),
};

export const PostApiSchema = Schema.Struct({ id: Schema.String, ...postFields });

export const PostSchema = Schema.Struct({
  id: key("Post URN, `urn:li:share:{id}` or `urn:li:ugcPost:{id}`."),
  version,
  ...postFields,
})
  .annotate({ description: "Posts the ads show: text, media and landing page." })
  .pipe(Iceberg.identifier("id"));

export type Post = Schema.Schema.Type<typeof PostSchema>;
