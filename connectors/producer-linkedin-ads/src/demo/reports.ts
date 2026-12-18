import type { Demo } from "@useairfoil/connector-kit";

import { DateTime, Record } from "effect";

import {
  account,
  campaigns,
  campaignUrn,
  conversions,
  conversionUrn,
  creativesPerCampaign,
  creativeUrn,
  day,
  devices,
  groupUrn,
  leadFormUrn,
  members,
  placements,
  type Rows,
  runs,
  split,
} from "./shared";

type Counts = Record.ReadonlyRecord<
  | "impressions"
  | "clicks"
  | "landingPageClicks"
  | "totalEngagements"
  | "reactions"
  | "comments"
  | "shares"
  | "follows"
  | "videoViews"
  | "videoCompletions"
  | "oneClickLeadFormOpens"
  | "oneClickLeads"
  | "externalWebsiteConversions"
  | "cost",
  number
>;

const add = (a: Counts, b: Counts): Counts => Record.union(a, b, (x, y) => x + y);

const scale = (counts: Counts, weight: number): Counts =>
  Record.map(counts, (count, key) =>
    key === "cost" ? Math.round(count * weight * 100) / 100 : Math.round(count * weight),
  );

/** The metrics the demo fills, in LinkedIn's names and types. */
const metrics = ({ cost, ...counts }: Counts) => ({
  ...Record.map(counts, (count) => BigInt(count)),
  costInLocalCurrency: cost,
  costInUsd: cost,
});

const accountId = account.urn.split(":").at(-1) ?? "";

const firstNames = ["Priya", "Daniel", "Sofia", "Marcus", "Aiko", "Lena", "Tomas", "Grace"];
const lastNames = ["Rao", "Becker", "Moreau", "Okafor", "Tanaka", "Novak", "Silva", "Hughes"];
const companies = ["Northwind Traders", "Contoso", "Fabrikam", "Tailspin Toys", "Litware"];

/**
 * One group is one day of reports and leads, counting back from today. Day
 * rows are summed into the month rows, so they add up.
 */
export const dayRows = (index: number, { faker, now }: Demo.DemoContext): Rows => {
  const rows: Rows = {
    account_analytics_daily: [],
    campaign_group_analytics_daily: [],
    campaign_analytics_daily: [],
    creative_analytics_daily: [],
    account_analytics_monthly: [],
    campaign_analytics_monthly: [],
    campaign_conversion_analytics_daily: [],
    campaign_device_analytics_daily: [],
    campaign_placement_analytics_daily: [],
    account_demographics_monthly: [],
    lead_form_responses: [],
  };

  const today = new Date(now.getTime() - index * day);
  const date = DateTime.formatIsoDateUtc(DateTime.fromDateUnsafe(today));
  const base = { version: now, account: account.urn, date };
  const byGroup = new Map<number, Counts>();
  const byCampaign: Array<readonly [string, Counts]> = [];
  let total: Counts | undefined;

  for (const run of runs(now)) {
    if (today < run.started || (run.stopped && today > run.stopped)) continue;
    const c = run.campaign;
    const [g, , objectiveType, budget] = campaigns[c] ?? campaigns[0];
    const video = objectiveType === "VIDEO_VIEWS";
    const leads = objectiveType === "LEAD_GENERATION";

    // Spend a share of the daily budget, at a cost per 1,000 impressions of $30-60.
    const cost = Math.round(budget * faker.number.float({ min: 0.75, max: 1 }) * 100) / 100;
    const impressions = Math.round((cost / faker.number.float({ min: 30, max: 60 })) * 1000);
    const clicks = Math.round(impressions * faker.number.float({ min: 0.004, max: 0.009 }));
    const reactions = Math.round(impressions * 0.002);
    const comments = Math.round(reactions * 0.08);
    const shares = Math.round(reactions * 0.05);
    const follows = Math.round(impressions * 0.0004);
    const opens = leads ? Math.round(clicks * 0.6) : 0;
    const counts: Counts = {
      impressions,
      clicks,
      landingPageClicks: leads ? 0 : Math.round(clicks * 0.8),
      totalEngagements: clicks + reactions + comments + shares + follows,
      reactions,
      comments,
      shares,
      follows,
      videoViews: video ? Math.round(impressions * 0.3) : 0,
      videoCompletions: video ? Math.round(impressions * 0.08) : 0,
      oneClickLeadFormOpens: opens,
      oneClickLeads: Math.round(opens * faker.number.float({ min: 0.1, max: 0.2 })),
      externalWebsiteConversions: leads ? 0 : Math.round(clicks * 0.03),
      cost,
    };

    rows.campaign_analytics_daily.push({
      ...base,
      id: [accountId, campaignUrn(c), date].join("|"),
      campaign: campaignUrn(c),
      ...metrics(counts),
    });

    split(counts.impressions, [60, 40]).forEach((share, k) => {
      const weight = counts.impressions > 0 ? share / counts.impressions : 0;
      rows.creative_analytics_daily.push({
        ...base,
        id: [accountId, creativeUrn(c, k), date].join("|"),
        creative: creativeUrn(c, k),
        ...metrics(scale(counts, weight)),
      });
    });

    for (const [device, weight] of devices) {
      rows.campaign_device_analytics_daily.push({
        ...base,
        id: [accountId, campaignUrn(c), device, date].join("|"),
        campaign: campaignUrn(c),
        device,
        ...metrics(scale(counts, weight / 100)),
      });
    }

    for (const [placement, weight] of placements) {
      if (leads && placement === "off-site") continue;
      rows.campaign_placement_analytics_daily.push({
        ...base,
        id: [accountId, campaignUrn(c), placement, date].join("|"),
        campaign: campaignUrn(c),
        placement,
        ...metrics(scale(counts, leads ? 1 : weight / 100)),
      });
    }

    // Lead campaigns count booked demos; the rest count trials and page visits.
    const rules = leads ? [0] : [1, 2];
    rules.forEach((r) => {
      const postClick =
        r === 0 ? counts.oneClickLeads : r === 1 ? counts.externalWebsiteConversions : clicks;
      if (postClick === 0) return;
      const postView = Math.round(postClick * 0.25);
      rows.campaign_conversion_analytics_daily.push({
        ...base,
        id: [accountId, campaignUrn(c), conversionUrn(r), date].join("|"),
        campaign: campaignUrn(c),
        conversion: conversionUrn(r),
        externalWebsiteConversions: BigInt(postClick + postView),
        externalWebsitePostClickConversions: BigInt(postClick),
        externalWebsitePostViewConversions: BigInt(postView),
        conversionValueInLocalCurrency: conversions[r]?.[1] === "LEAD" ? postClick * 150 : 0,
      });
    });

    for (let n = 0; n < counts.oneClickLeads; n++) {
      const first = faker.helpers.arrayElement(firstNames);
      const last = faker.helpers.arrayElement(lastNames);
      const company = faker.helpers.arrayElement(companies);
      const submittedAt = new Date(today.getTime() - faker.number.int({ min: 0, max: day - 1 }));
      rows.lead_form_responses.push({
        id: `${faker.string.uuid()}-${n}`,
        version: now,
        owner: { sponsoredAccount: account.urn },
        leadType: "SPONSORED",
        versionedLeadGenFormUrn: `urn:li:versionedLeadGenForm:(${leadFormUrn},2)`,
        leadMetadata: { sponsoredLeadMetadata: { campaign: campaignUrn(c) } },
        associatedEntity: JSON.stringify({
          sponsoredCreative: creativeUrn(c, n % creativesPerCampaign),
        }),
        submittedAt,
        testLead: false,
        formResponse: JSON.stringify({
          answers: [
            { questionId: 1, answerDetails: { textQuestionAnswer: { answer: first } } },
            { questionId: 2, answerDetails: { textQuestionAnswer: { answer: last } } },
            {
              questionId: 3,
              answerDetails: {
                textQuestionAnswer: {
                  answer: `${first}.${last}@${company.replace(/ /g, "")}.example`.toLowerCase(),
                },
              },
            },
            { questionId: 4, answerDetails: { textQuestionAnswer: { answer: company } } },
          ],
          consentResponses: [],
        }),
      });
    }

    const group = byGroup.get(g);
    byGroup.set(g, group ? add(group, counts) : counts);
    byCampaign.push([campaignUrn(c), counts]);
    total = total ? add(total, counts) : counts;
  }

  for (const [g, counts] of byGroup) {
    rows.campaign_group_analytics_daily.push({
      ...base,
      id: [accountId, groupUrn(g), date].join("|"),
      campaignGroup: groupUrn(g),
      ...metrics(counts),
    });
  }

  if (total) {
    rows.account_analytics_daily.push({
      ...base,
      id: [accountId, date].join("|"),
      ...metrics(total),
    });
  }

  // Month rows come once, from today's group, as about this month's days so far.
  if (index === 0 && total) {
    const month = `${date.slice(0, 8)}01`;
    const days = today.getUTCDate();
    const monthBase = { ...base, date: month };
    rows.account_analytics_monthly.push({
      ...monthBase,
      id: [accountId, month].join("|"),
      ...metrics(scale(total, days)),
    });
    for (const [campaign, counts] of byCampaign) {
      rows.campaign_analytics_monthly.push({
        ...monthBase,
        id: [accountId, campaign, month].join("|"),
        campaign,
        ...metrics(scale(counts, days)),
      });
    }
    // LinkedIn returns only the top values per pivot, so shares don't add up to 100%.
    for (const [pivot, values] of members) {
      for (const [value, valueName, weight] of values) {
        rows.account_demographics_monthly.push({
          ...monthBase,
          id: [accountId, pivot, value, month].join("|"),
          pivot,
          value,
          valueName,
          ...metrics(scale(total, (days * weight) / 100)),
        });
      }
    }
  }

  return rows;
};
