import type { Demo } from "@useairfoil/connector-kit";

import type {
  AdAccount,
  AdAccountUser,
  AdSegment,
  Campaign,
  CampaignGroup,
  Conversion,
  Creative,
  LeadForm,
  Post,
} from "../schemas/objects";

import {
  account,
  campaignUrn,
  campaigns,
  conversions,
  conversionUrn,
  creativesPerCampaign,
  creativeUrn,
  day,
  groups,
  groupUrn,
  historyDays,
  leadFormUrn,
  postUrn,
  runs,
} from "./shared";

const stamps = (created: Date, lastModified: Date) => ({
  created: { time: created },
  lastModified: { time: lastModified },
});

const money = (amount: number) => ({ amount: amount.toFixed(2), currencyCode: account.currency });

const copy = [
  ["See how data teams ship pipelines in hours, not weeks.", "https://acme.example.com/demo"],
  ["Your warehouse, always fresh. Try Acme free for 14 days.", "https://acme.example.com/trial"],
] as const;

/** The ad account and everything in it, written once. */
export const setupRows = ({ faker, now }: Demo.DemoContext) => {
  const opened = new Date(now.getTime() - (historyDays + 30) * day);
  const all = runs(now);

  const adAccounts: Array<AdAccount> = [
    {
      id: account.urn,
      version: now,
      name: account.name,
      currency: account.currency,
      status: "ACTIVE",
      type: "BUSINESS",
      test: false,
      reference: account.organization,
      servingStatuses: ["RUNNABLE"],
      notifiedOnCampaignOptimization: true,
      notifiedOnCreativeApproval: true,
      notifiedOnCreativeRejection: true,
      notifiedOnEndOfCampaign: true,
      notifiedOnNewFeaturesEnabled: false,
      changeAuditStamps: stamps(opened, opened),
    },
  ];

  const adAccountUsers: Array<AdAccountUser> = [
    ["urn:li:person:Xb3kP9mQ2a", "ACCOUNT_BILLING_ADMIN"],
    ["urn:li:person:Lq7wN4tR8c", "CAMPAIGN_MANAGER"],
  ].map(([user = "", role]) => ({
    id: `${account.urn}:${user}`,
    version: now,
    account: account.urn,
    user,
    role,
    changeAuditStamps: stamps(opened, opened),
  }));

  const campaignGroups: Array<CampaignGroup> = groups.map(([name, objectiveType], g) => {
    const members = all.filter(({ campaign }) => campaigns[campaign]?.[0] === g);
    const started = new Date(Math.min(...members.map(({ started }) => started.getTime())));
    const running = members.some(({ stopped }) => stopped === undefined);
    return {
      id: groupUrn(g),
      version: now,
      account: account.urn,
      name,
      status: running ? "ACTIVE" : "COMPLETED",
      test: false,
      backfilled: false,
      runSchedule: { start: started },
      servingStatuses: running ? ["RUNNABLE"] : ["STOPPED"],
      objectiveType,
      changeAuditStamps: stamps(started, started),
    };
  });

  const campaignRows: Array<Campaign> = [];
  const creatives: Array<Creative> = [];
  const posts: Array<Post> = [];

  for (const { campaign: c, started, stopped } of all) {
    const [g, name, objectiveType, budget] = campaigns[c] ?? campaigns[0];
    const video = objectiveType === "VIDEO_VIEWS";
    const leads = objectiveType === "LEAD_GENERATION";
    campaignRows.push({
      id: campaignUrn(c),
      version: now,
      account: account.urn,
      campaignGroup: groupUrn(g),
      name,
      status: stopped ? "COMPLETED" : "ACTIVE",
      type: "SPONSORED_UPDATES",
      format: video ? "SINGLE_VIDEO" : "STANDARD_UPDATE",
      objectiveType,
      costType: video ? "CPV" : "CPM",
      optimizationTargetType: leads ? "MAX_LEAD" : "MAX_CLICK",
      creativeSelection: "OPTIMIZED",
      pacingStrategy: "LIFETIME",
      politicalIntent: "NOT_POLITICAL",
      test: false,
      offsiteDeliveryEnabled: !leads,
      audienceExpansionEnabled: false,
      connectedTelevisionOnly: false,
      locale: { country: "US", language: "en" },
      dailyBudget: money(budget),
      unitCost: money(faker.number.float({ min: 8, max: 35, fractionDigits: 2 })),
      runSchedule: stopped ? { start: started, end: stopped } : { start: started },
      servingStatuses: stopped ? ["CAMPAIGN_END_DATE_HOLD"] : ["RUNNABLE"],
      associatedEntity: account.organization,
      targetingCriteria: JSON.stringify({
        include: {
          and: [
            { or: { "urn:li:adTargetingFacet:locations": ["urn:li:geo:103644278"] } },
            { or: { "urn:li:adTargetingFacet:titles": ["urn:li:title:9", "urn:li:title:1586"] } },
          ],
        },
      }),
      changeAuditStamps: stamps(started, stopped ?? started),
    });

    for (let k = 0; k < creativesPerCampaign; k++) {
      const [text, landingPage] = copy[k] ?? copy[0];
      creatives.push({
        id: creativeUrn(c, k),
        version: now,
        account: account.urn,
        campaign: campaignUrn(c),
        name: `${name} - ${k === 0 ? "A" : "B"}`,
        intendedStatus: stopped ? "PAUSED" : "ACTIVE",
        isServing: !stopped,
        isTest: false,
        review: { status: "APPROVED" },
        ...(leads
          ? { leadgenCallToAction: { destination: leadFormUrn, label: "REQUEST_DEMO" } }
          : {}),
        contentReference: postUrn(c, k),
        content: JSON.stringify({ reference: postUrn(c, k) }),
        createdAt: started,
        createdBy: "urn:li:person:Lq7wN4tR8c",
        lastModifiedAt: started,
        lastModifiedBy: "urn:li:person:Lq7wN4tR8c",
      });
      posts.push({
        id: postUrn(c, k),
        version: now,
        author: account.organization,
        commentary: text,
        content: JSON.stringify(
          video
            ? { media: { id: `urn:li:video:D4E10AQ${c}${k}`, title: "Acme in 60 seconds" } }
            : { media: { id: `urn:li:image:D4E10AQ${c}${k}`, altText: "Acme dashboard" } },
        ),
        ...(leads ? {} : { contentLandingPage: landingPage }),
        contentCallToActionLabel: leads ? "REQUEST_DEMO" : "LEARN_MORE",
        visibility: "PUBLIC",
        lifecycleState: "PUBLISHED",
        distribution: { feedDistribution: "NONE" },
        adContext: {
          dscAdAccount: account.urn,
          dscAdType: video ? "VIDEO" : "STANDARD",
          dscName: `${name} - ${k === 0 ? "A" : "B"}`,
          dscStatus: "ACTIVE",
          isDsc: true,
        },
        isReshareDisabledByAuthor: false,
        createdAt: started,
        lastModifiedAt: started,
        publishedAt: started,
      });
    }
  }

  const conversionRows: Array<Conversion> = conversions.map(([name, type], r) => ({
    id: conversionUrn(r),
    version: now,
    account: account.urn,
    name,
    type,
    enabled: true,
    attributionType: "LAST_TOUCH_BY_CAMPAIGN",
    postClickAttributionWindowSize: 30n,
    viewThroughAttributionWindowSize: 7n,
    ...(type === "LEAD" ? { value: money(150) } : {}),
    valueType: type === "LEAD" ? "FIXED" : "NO_VALUE",
    campaigns: campaigns.map((_, c) => campaignUrn(c)),
    created: opened,
    lastModified: opened,
    lastCallbackAt: now,
  }));

  const adSegments: Array<AdSegment> = [
    ["Website visitors 90d", "RETARGETING", 48_000n],
    ["Target accounts - Q1", "BULK", 125_000n],
  ].map(([name, type, approximateMemberCount], s) => ({
    id: `urn:li:adSegment:1146264${s}`,
    version: now,
    account: account.urn,
    name: String(name),
    status: "READY",
    type: String(type),
    approximateMemberCount: BigInt(approximateMemberCount ?? 0n),
    created: { time: opened },
    lastModified: { time: now },
  }));

  const leadForms: Array<LeadForm> = [
    {
      id: leadFormUrn,
      version: now,
      owner: { sponsoredAccount: account.urn },
      name: "Demo request",
      state: "PUBLISHED",
      versionId: 2n,
      creationLocale: { country: "US", language: "en" },
      content: JSON.stringify({
        headline: { localized: { en_US: "Book a 20 minute demo" } },
        questions: [
          { questionId: 1, name: "firstName", predefinedField: "FIRST_NAME" },
          { questionId: 2, name: "lastName", predefinedField: "LAST_NAME" },
          { questionId: 3, name: "email", predefinedField: "WORK_EMAIL" },
          { questionId: 4, name: "company", predefinedField: "COMPANY_NAME" },
        ],
      }),
      created: opened,
      lastModified: opened,
    },
  ];

  return {
    ad_accounts: adAccounts,
    ad_account_users: adAccountUsers,
    campaign_groups: campaignGroups,
    campaigns: campaignRows,
    creatives,
    posts,
    conversions: conversionRows,
    ad_segments: adSegments,
    lead_forms: leadForms,
  };
};
