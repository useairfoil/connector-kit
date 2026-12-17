import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Layer, Option } from "effect";
import { TestClock } from "effect/testing";

import { ApiFailure } from "../src/client/client";
import { LinkedInAdsConnector } from "../src/index";
import { connectorLayer, type FakeApi, makeFakeClient, plain } from "./helpers";

// Shapes from LinkedIn's docs samples.
const account = (id: number) => ({
  id,
  name: `Account ${id}`,
  currency: "USD",
  status: "ACTIVE",
  type: "BUSINESS",
  test: false,
  reference: "urn:li:organization:2414183",
  servingStatuses: ["RUNNABLE"],
  changeAuditStamps: {
    created: { actor: "urn:li:person:fGcyYDdglZ", time: 1449768717000 },
    lastModified: { actor: "urn:li:unknown:0", time: 1477941718075 },
  },
  version: { versionTag: "10" },
});

const creative = {
  id: "urn:li:sponsoredCreative:119962155",
  account: "urn:li:sponsoredAccount:501",
  campaign: "urn:li:sponsoredCampaign:360035215",
  intendedStatus: "ACTIVE",
  isServing: true,
  isTest: false,
  content: { reference: "urn:li:share:6778045555198214144" },
  createdAt: 1624249280000,
  lastModifiedAt: 1624249280000,
};

const objects: Record<string, unknown> = {
  "/adAccounts": { elements: [account(501), account(502)] },
  "/adAccountUsers": {
    elements: [
      {
        account: "urn:li:sponsoredAccount:501",
        user: "urn:li:person:AeioYvX34u",
        role: "CAMPAIGN_MANAGER",
        changeAuditStamps: {
          created: { time: 1509484815000 },
          lastModified: { time: 1509484815000 },
        },
      },
    ],
  },
  "/adAccounts/501/adCampaignGroups": {
    elements: [
      {
        id: 604716214,
        account: "urn:li:sponsoredAccount:501",
        name: "CampaignGroup2",
        status: "ACTIVE",
        runSchedule: { start: 1234567890987, end: 9876543210123 },
        totalBudget: { amount: "60000", currencyCode: "USD" },
      },
    ],
  },
  "/adAccounts/501/adCampaigns": {
    elements: [
      {
        id: 360035215,
        account: "urn:li:sponsoredAccount:501",
        campaignGroup: "urn:li:sponsoredCampaignGroup:604716214",
        name: "Campaign Sponsored update B",
        status: "ACTIVE",
        type: "SPONSORED_UPDATES",
        costType: "CPC",
        unitCost: { amount: "15", currencyCode: "USD" },
        locale: { country: "US", language: "en" },
        targetingCriteria: {
          include: {
            and: [{ or: { "urn:li:adTargetingFacet:locations": ["urn:li:geo:103644278"] } }],
          },
        },
      },
    ],
  },
  "/adAccounts/501/creatives": { elements: [creative] },
  "/posts": {
    results: {
      "urn:li:share:6778045555198214144": {
        id: "urn:li:share:6778045555198214144",
        author: "urn:li:organization:5515715",
        commentary: "Ad text",
        distribution: { feedDistribution: "NONE", thirdPartyDistributionChannels: [] },
        content: { media: { id: "urn:li:video:C5F10AQGKQg_6y2a4sQ" } },
        lifecycleState: "PUBLISHED",
        createdAt: 1631924038940,
      },
    },
    statuses: {},
    errors: {},
  },
  "/conversions": {
    elements: [
      {
        id: 104012,
        account: "urn:li:sponsoredAccount:501",
        name: "Thank you page",
        type: "ADD_TO_CART",
        enabled: true,
        postClickAttributionWindowSize: 30,
        viewThroughAttributionWindowSize: 7,
        value: { amount: "10", currencyCode: "USD" },
        urlMatchRuleExpression: [[{ matchType: "CONTAINS", matchValue: "thankyou" }]],
        campaigns: ["urn:li:sponsoredCampaign:360035215"],
        created: 1563230311551,
        lastModified: 1563230311551,
      },
    ],
  },
  "/adSegments": {
    elements: [
      {
        id: 11462646,
        account: "urn:li:sponsoredAccount:501",
        name: "Website visitors",
        type: "RETARGETING",
        status: "READY",
        approximateMemberCount: 0,
        created: { actor: "urn:li:unknown:0", time: 1651486505000 },
        lastModified: { actor: "urn:li:unknown:0", time: 1651972148000 },
      },
    ],
  },
  "/leadForms": {
    elements: [
      {
        id: 6083,
        owner: { sponsoredAccount: "urn:li:sponsoredAccount:501" },
        name: "Demo request",
        state: "PUBLISHED",
        versionId: 1,
        created: 1610579725356,
        lastModified: 1610579725356,
      },
    ],
  },
  "/leadFormResponses": {
    elements: [
      {
        id: "aaaabbbb-0000-cccc-1111-dddd2222eeee-5",
        owner: { sponsoredAccount: "urn:li:sponsoredAccount:501" },
        leadType: "SPONSORED",
        versionedLeadGenFormUrn: "urn:li:versionedLeadGenForm:(urn:li:leadGenForm:6083,1)",
        leadMetadata: { sponsoredLeadMetadata: { campaign: "urn:li:sponsoredCampaign:360035215" } },
        submittedAt: 1686182358881,
        testLead: false,
        formResponse: {
          answers: [{ answerDetails: { textQuestionAnswer: { answer: "Hello" } }, questionId: 1 }],
        },
      },
    ],
  },
};

const fake: FakeApi = (path, query) => {
  if (path === "/adAnalytics") {
    const metrics = (query.fields ?? "").split(",").slice(2);
    const pivot = query.pivot ?? "";
    return {
      elements: [
        {
          pivotValues: [pivot === "ACCOUNT" ? "urn:li:sponsoredAccount:501" : "urn:li:title:9"],
          dateRange: {
            start: { year: 2026, month: 12, day: 1 },
            end: { year: 2026, month: 12, day: 1 },
          },
          ...Object.fromEntries(
            metrics.map((name) => [name, name.startsWith("cost") ? "19.91833" : 3]),
          ),
        },
      ],
    };
  }
  if (path === "/adTargetingEntities") {
    return {
      elements: [
        { urn: "urn:li:title:9", name: "Engineer", facetUrn: "urn:li:adTargetingFacet:titles" },
      ],
    };
  }
  return objects[path] ?? { elements: [] };
};

const now = Date.parse("2026-12-17T12:00:00.000Z");

const build = (api: FakeApi = fake) =>
  Effect.gen(function* () {
    yield* TestClock.setTime(now);
    const { client, requests } = yield* makeFakeClient(api);
    const built = Layer.succeedContext(yield* Layer.build(connectorLayer(client)));
    const connector = yield* LinkedInAdsConnector.LinkedInAdsConnector.pipe(Effect.provide(built));
    const resource = (name: string) =>
      Effect.gen(function* () {
        const found = yield* Effect.fromOption(
          Option.fromNullishOr(connector.resources.find((item) => item.name === name)),
        );
        return {
          backfill: yield* Effect.fromOption(Option.fromNullishOr(found.backfill)),
          changes: yield* Effect.fromOption(Option.fromNullishOr(found.changes)),
        };
      });
    return { built, connector, requests, resource };
  });

describe("resources", () => {
  it.effect("checks every table with one small read", () =>
    Effect.gen(function* () {
      const { built, connector, requests } = yield* build();
      const result = yield* ConnectorApp.check(LinkedInAdsConnector.LinkedInAdsConnector, built, {
        resources: connector.resources.map((resource) => resource.name),
      });
      expect(Object.values(result).every((check) => check._tag === "ok")).toBe(true);
      expect((yield* requests).filter((request) => !request.startsWith("/adAnalytics")))
        .toMatchInlineSnapshot(`
          [
            "/adAccounts q=search search=(status:(values:List(ACTIVE,CANCELED,DRAFT,PENDING_DELETION,REMOVED)))",
            "/adAccountUsers q=accounts accounts=urn%3Ali%3AsponsoredAccount%3A501",
            "/adAccounts/501/adCampaignGroups q=search search=(status:(values:List(ACTIVE,PAUSED,ARCHIVED,CANCELED,DRAFT,PENDING_DELETION,REMOVED)))",
            "/adAccounts/501/adCampaigns q=search search=(status:(values:List(ACTIVE,PAUSED,ARCHIVED,CANCELED,DRAFT,PENDING_DELETION,REMOVED,COMPLETED)))",
            "/adAccounts/501/creatives q=criteria intendedStatuses=List(ACTIVE,PAUSED,ARCHIVED,CANCELED,DRAFT,PENDING_DELETION,REMOVED) sortOrder=ASCENDING",
            "/adAccounts/501/creatives q=criteria intendedStatuses=List(ACTIVE,PAUSED,ARCHIVED,CANCELED,DRAFT,PENDING_DELETION,REMOVED) sortOrder=ASCENDING",
            "/posts ids=List(urn%3Ali%3Ashare%3A6778045555198214144)",
            "/conversions q=account account=urn%3Ali%3AsponsoredAccount%3A501",
            "/adSegments q=accounts accounts=List(urn%3Ali%3AsponsoredAccount%3A501)",
            "/leadForms q=owner owner=(sponsoredAccount:urn%3Ali%3AsponsoredAccount%3A501)",
            "/leadFormResponses q=owner owner=(sponsoredAccount:urn%3Ali%3AsponsoredAccount%3A501) leadType=(leadType:SPONSORED)",
            "/adTargetingEntities q=urns urns=List(urn%3Ali%3Atitle%3A9)",
          ]
        `);
    }),
  );

  it.effect("backfills one account per page and maps rows to URN keys", () =>
    Effect.gen(function* () {
      const { resource } = yield* build();
      const { backfill } = yield* resource("campaigns");
      const first = yield* backfill.fetch({ cutoff: "2026-12-17T00:00:00.000Z" });
      const second = yield* backfill.fetch({
        cutoff: "2026-12-17T00:00:00.000Z",
        pageCursor: first.nextPageCursor,
      });
      expect([first.hasMore, first.nextPageCursor, second.hasMore]).toEqual([true, 1, false]);
      expect(plain(first.rows)).toMatchInlineSnapshot(`
        [
          {
            "account": "urn:li:sponsoredAccount:501",
            "campaignGroup": "urn:li:sponsoredCampaignGroup:604716214",
            "costType": "CPC",
            "id": "urn:li:sponsoredCampaign:360035215",
            "locale": {
              "country": "US",
              "language": "en",
            },
            "name": "Campaign Sponsored update B",
            "status": "ACTIVE",
            "targetingCriteria": "{"include":{"and":[{"or":{"urn:li:adTargetingFacet:locations":["urn:li:geo:103644278"]}}]}}",
            "type": "SPONSORED_UPDATES",
            "unitCost": {
              "amount": "15",
              "currencyCode": "USD",
            },
            "version": "2026-12-17T12:00:00.000Z",
          },
        ]
      `);

      const creatives = yield* resource("creatives");
      const page = yield* creatives.backfill.fetch({ cutoff: "2026-12-17T00:00:00.000Z" });
      expect(plain(page.rows)).toMatchInlineSnapshot(`
        [
          {
            "account": "urn:li:sponsoredAccount:501",
            "campaign": "urn:li:sponsoredCampaign:360035215",
            "content": "{"reference":"urn:li:share:6778045555198214144"}",
            "contentReference": "urn:li:share:6778045555198214144",
            "createdAt": "2021-06-21T04:21:20.000Z",
            "id": "urn:li:sponsoredCreative:119962155",
            "intendedStatus": "ACTIVE",
            "isServing": true,
            "isTest": false,
            "lastModifiedAt": "2021-06-21T04:21:20.000Z",
            "version": "2026-12-17T12:00:00.000Z",
          },
        ]
      `);
    }),
  );

  it.effect("reads only new leads on changes", () =>
    Effect.gen(function* () {
      const { resource, requests } = yield* build();
      const { changes } = yield* resource("lead_form_responses");
      const result = yield* changes.fetch({ cursor: "2026-12-17T10:00:00.000Z" });
      expect(result.cursor).toBe("2026-12-17T12:00:00.000Z");
      expect((yield* requests).filter((request) => request.startsWith("/leadFormResponses")))
        .toMatchInlineSnapshot(`
          [
            "/leadFormResponses q=owner owner=(sponsoredAccount:urn%3Ali%3AsponsoredAccount%3A501) leadType=(leadType:SPONSORED) submittedAtTimeRange=(start:1797498000000)",
            "/leadFormResponses q=owner owner=(sponsoredAccount:urn%3Ali%3AsponsoredAccount%3A502) leadType=(leadType:SPONSORED) submittedAtTimeRange=(start:1797498000000)",
          ]
        `);
    }),
  );

  it.effect("joins report metrics across requests and names member values", () =>
    Effect.gen(function* () {
      const { resource, requests } = yield* build();
      const { changes } = yield* resource("account_analytics_daily");
      const result = yield* changes.fetch({ cursor: "2026-12-16T00:00:00.000Z" });
      // 40 metrics take 3 requests per account, joined into one row each.
      expect(result.rows.length).toBe(2);
      expect(plain(result.rows[0])).toMatchInlineSnapshot(`
        {
          "account": "urn:li:sponsoredAccount:501",
          "actionClicks": "3n",
          "adUnitClicks": "3n",
          "appointmentsScheduled": "3n",
          "approximateMemberReach": "3n",
          "averageDwellTime": 3,
          "clicks": "3n",
          "comments": "3n",
          "companyPageClicks": "3n",
          "conversionValueInLocalCurrency": 3,
          "costInLocalCurrency": 19.91833,
          "costInUsd": 19.91833,
          "date": "2026-12-01",
          "externalWebsiteConversions": "3n",
          "externalWebsitePostClickConversions": "3n",
          "externalWebsitePostViewConversions": "3n",
          "follows": "3n",
          "id": "501|2026-12-01",
          "impressions": "3n",
          "jobApplications": "3n",
          "jobApplyClicks": "3n",
          "landingPageClicks": "3n",
          "memberFollows": "3n",
          "oneClickLeadFormOpens": "3n",
          "oneClickLeads": "3n",
          "opens": "3n",
          "otherEngagements": "3n",
          "qualifiedLeads": "3n",
          "reactions": "3n",
          "registrations": "3n",
          "sends": "3n",
          "shares": "3n",
          "textUrlClicks": "3n",
          "totalEngagements": "3n",
          "version": "2026-12-17T12:00:00.000Z",
          "videoCompletions": "3n",
          "videoFirstQuartileCompletions": "3n",
          "videoMidpointCompletions": "3n",
          "videoStarts": "3n",
          "videoThirdQuartileCompletions": "3n",
          "videoViews": "3n",
          "videoWatchTime": "3n",
          "viralClicks": "3n",
          "viralImpressions": "3n",
        }
      `);
      expect((yield* requests).filter((request) => request.startsWith("/adAnalytics")).slice(0, 3))
        .toMatchInlineSnapshot(`
          [
            "/adAnalytics q=analytics pivot=ACCOUNT timeGranularity=DAILY dateRange=(start:(year:2026,month:11,day:18),end:(year:2026,month:12,day:17)) accounts=List(urn%3Ali%3AsponsoredAccount%3A501) fields=pivotValues,dateRange,impressions,clicks,landingPageClicks,costInLocalCurrency,costInUsd,totalEngagements,reactions,comments,shares,follows,otherEngagements,companyPageClicks,actionClicks,adUnitClicks,textUrlClicks,oneClickLeads,oneClickLeadFormOpens,qualifiedLeads",
            "/adAnalytics q=analytics pivot=ACCOUNT timeGranularity=DAILY dateRange=(start:(year:2026,month:11,day:18),end:(year:2026,month:12,day:17)) accounts=List(urn%3Ali%3AsponsoredAccount%3A501) fields=pivotValues,dateRange,externalWebsiteConversions,externalWebsitePostClickConversions,externalWebsitePostViewConversions,conversionValueInLocalCurrency,videoViews,videoStarts,videoFirstQuartileCompletions,videoMidpointCompletions,videoThirdQuartileCompletions,videoCompletions,videoWatchTime,sends,opens,viralImpressions,viralClicks,approximateMemberReach,averageDwellTime,jobApplications",
            "/adAnalytics q=analytics pivot=ACCOUNT timeGranularity=DAILY dateRange=(start:(year:2026,month:11,day:18),end:(year:2026,month:12,day:17)) accounts=List(urn%3Ali%3AsponsoredAccount%3A501) fields=pivotValues,dateRange,jobApplyClicks,registrations,memberFollows,appointmentsScheduled",
          ]
        `);
      expect(result.cursor).toMatchInlineSnapshot(
        `"{"through":{"501":"2026-12-17","502":"2026-12-17"}}"`,
      );

      const demographics = yield* resource("account_demographics_monthly");
      const month = yield* demographics.changes.fetch({ cursor: result.cursor });
      expect(plain(month.rows[0])).toMatchInlineSnapshot(`
        {
          "account": "urn:li:sponsoredAccount:501",
          "clicks": "3n",
          "comments": "3n",
          "costInLocalCurrency": 19.91833,
          "costInUsd": 19.91833,
          "date": "2026-12-01",
          "externalWebsiteConversions": "3n",
          "follows": "3n",
          "id": "501|MEMBER_JOB_TITLE|urn:li:title:9|2026-12-01",
          "impressions": "3n",
          "landingPageClicks": "3n",
          "oneClickLeadFormOpens": "3n",
          "oneClickLeads": "3n",
          "opens": "3n",
          "pivot": "MEMBER_JOB_TITLE",
          "reactions": "3n",
          "sends": "3n",
          "shares": "3n",
          "totalEngagements": "3n",
          "value": "urn:li:title:9",
          "valueName": "Engineer",
          "version": "2026-12-17T12:00:00.000Z",
          "videoCompletions": "3n",
          "videoViews": "3n",
        }
      `);
    }),
  );

  it.effect("halves a report window that hits 15,000 rows", () =>
    Effect.gen(function* () {
      const week = "(start:(year:2026,month:12,day:10),end:(year:2026,month:12,day:16))";
      const full = Array.from({ length: 15_000 }, (_, index) => ({
        pivotValues: [`urn:li:sponsoredCreative:${index}`],
        dateRange: { start: { year: 2026, month: 12, day: 10 } },
      }));
      const { resource, requests } = yield* build((path, query) =>
        path === "/adAnalytics"
          ? { elements: query.dateRange === week ? full : [] }
          : fake(path, query),
      );
      const { backfill } = yield* resource("creative_analytics_daily");
      yield* backfill.fetch({
        cutoff: "2026-12-17T00:00:00.000Z",
        pageCursor: JSON.stringify({ account: 0, from: "2026-12-10" }),
      });
      expect(
        (yield* requests)
          .filter((request) => request.startsWith("/adAnalytics"))
          .map((request) => request.match(/dateRange=(\S+)/)?.[1]),
      ).toMatchInlineSnapshot(`
        [
          "(start:(year:2026,month:12,day:10),end:(year:2026,month:12,day:16))",
          "(start:(year:2026,month:12,day:10),end:(year:2026,month:12,day:16))",
          "(start:(year:2026,month:12,day:10),end:(year:2026,month:12,day:16))",
          "(start:(year:2026,month:12,day:10),end:(year:2026,month:12,day:12))",
          "(start:(year:2026,month:12,day:10),end:(year:2026,month:12,day:12))",
          "(start:(year:2026,month:12,day:10),end:(year:2026,month:12,day:12))",
          "(start:(year:2026,month:12,day:13),end:(year:2026,month:12,day:16))",
          "(start:(year:2026,month:12,day:13),end:(year:2026,month:12,day:16))",
          "(start:(year:2026,month:12,day:13),end:(year:2026,month:12,day:16))",
        ]
      `);
    }),
  );

  it.effect("splits a monthly window on month ends", () =>
    Effect.gen(function* () {
      const full = Array.from({ length: 15_000 }, (_, index) => ({
        pivotValues: [`urn:li:sponsoredCampaign:${index}`],
        dateRange: { start: { year: 2026, month: 10, day: 1 } },
      }));
      const { resource, requests } = yield* build((path, query) => {
        if (path !== "/adAnalytics") return fake(path, query);
        const [, startMonth, endMonth] = query.dateRange?.match(/month:(\d+).*month:(\d+)/) ?? [];
        return { elements: startMonth === endMonth ? [] : full };
      });
      const { backfill } = yield* resource("campaign_analytics_monthly");
      yield* backfill.fetch({
        cutoff: "2026-12-17T00:00:00.000Z",
        pageCursor: JSON.stringify({ account: 0, from: "2026-10-01" }),
      });
      const ranges = (yield* requests).flatMap(
        (request) => request.match(/dateRange=(\S+)/)?.[1] ?? [],
      );
      expect([...new Set(ranges)]).toMatchInlineSnapshot(`
        [
          "(start:(year:2026,month:10,day:1),end:(year:2026,month:12,day:17))",
          "(start:(year:2026,month:10,day:1),end:(year:2026,month:10,day:31))",
          "(start:(year:2026,month:11,day:1),end:(year:2026,month:12,day:17))",
          "(start:(year:2026,month:11,day:1),end:(year:2026,month:11,day:30))",
          "(start:(year:2026,month:12,day:1),end:(year:2026,month:12,day:17))",
        ]
      `);
    }),
  );

  it.effect("skips windows older than LinkedIn keeps", () =>
    Effect.gen(function* () {
      const { resource } = yield* build((path, query) =>
        path === "/adAnalytics" && query.dateRange?.startsWith("(start:(year:2024")
          ? new ConnectorError({
              message: "LinkedIn API returned 400 (DATE_TOO_EARLY)",
              cause: new ApiFailure({ status: 400, code: "DATE_TOO_EARLY" }),
            })
          : fake(path, query),
      );
      const { backfill } = yield* resource("account_analytics_daily");
      const page = yield* backfill.fetch({ cutoff: "2026-12-17T00:00:00.000Z" });
      expect([page.rows, page.hasMore]).toEqual([[], true]);
    }),
  );
});
