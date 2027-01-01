import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Schema } from "effect";

import {
  CampaignFeedbackFields,
  CampaignFeedbackSchema,
  CampaignFields,
  CampaignFolderFields,
  CampaignFolderSchema,
  CampaignReportFields,
  CampaignReportSchema,
  CampaignSchema,
} from "../schemas/campaigns";
import {
  CampaignLocationFields,
  CampaignLocationSchema,
  DomainPerformanceFields,
  DomainPerformanceSchema,
  EmailActivityItemSchema,
  EmailActivitySchema,
  LinkFields,
  LinkSchema,
  ProductActivityFields,
  ProductActivitySchema,
  RecipientFields,
  RecipientSchema,
  UnsubscribeFields,
  UnsubscribeSchema,
} from "../schemas/reports";
import {
  campaignAt,
  campaignReport,
  checkLatestCampaign,
  daily,
  forEachParent,
  recentCampaigns,
  type ResourceContext,
  snapshot,
} from "./shared";

export const makeCampaigns = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "campaigns",
    rowSchema: CampaignSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(CampaignFields), "/campaigns", { items: "campaigns" }),
    )),
  });
});

export const makeCampaignFolders = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "campaign_folders",
    rowSchema: CampaignFolderSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(CampaignFolderFields), "/campaign-folders", { items: "folders" }),
    )),
  });
});

export const makeCampaignFeedback = Effect.fnUntraced(function* (context: ResourceContext) {
  const allCampaigns = context.client
    .list(Schema.Struct({ id: Schema.String }), "/campaigns", {
      items: "campaigns",
      params: { fields: "campaigns.id" },
    })
    .pipe(Effect.map((campaigns) => campaigns.map((campaign) => campaign.id)));
  const read = forEachParent(allCampaigns, (campaignId) =>
    context.client
      .list(Schema.Struct(CampaignFeedbackFields), `/campaigns/${campaignId}/feedback`, {
        items: "feedback",
      })
      .pipe(
        Effect.map((items) =>
          items.map((item) => ({ key: `${campaignId}:${item.feedback_id}`, ...item })),
        ),
      ),
  );
  return Resource.entity({
    name: "campaign_feedback",
    rowSchema: CampaignFeedbackSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeCampaignReports = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "campaign_reports",
    rowSchema: CampaignReportSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(CampaignReportFields), "/reports", { items: "reports" }),
    )),
  });
});

// An action can commit after a later one was read, so each read starts a bit early.
const changesOverlap = Duration.minutes(5);

/** One row per action. A click on two links at once is two rows, so the link is in the key. */
const readActivity = ({ client }: ResourceContext, campaignId: string, since?: string) =>
  client
    .list(EmailActivityItemSchema, `/reports/${campaignId}/email-activity`, {
      items: "emails",
      params: since === undefined ? {} : { since },
    })
    .pipe(
      Effect.map((emails) =>
        emails.flatMap(({ activity, ...email }) =>
          activity.map((action) => ({
            key: [
              email.campaign_id,
              email.email_id,
              action.action,
              action.timestamp.toISOString(),
              action.url,
            ]
              .filter((part) => part !== undefined)
              .join(":"),
            ...email,
            ...action,
          })),
        ),
      ),
    );

export const makeEmailActivity = (context: ResourceContext) =>
  Resource.entity({
    name: "campaign_email_activity",
    rowSchema: EmailActivitySchema,
    version: "timestamp",
    check: checkLatestCampaign(context, (campaignId) => readActivity(context, campaignId)),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const offset = typeof pageCursor === "number" ? pageCursor : 0;
          const campaignId = yield* campaignAt(context, offset, String(cutoff));
          if (campaignId === undefined) return { rows: [], hasMore: false };
          return {
            rows: yield* readActivity(context, campaignId),
            nextPageCursor: offset + 1,
            hasMore: true,
          };
        }),
    }),
    // Campaigns sent before the window keep their activity, but it isn't read again.
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: Duration.hours(1),
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* Cursor.nowIsoDateTime;
          const since = DateTime.formatIso(
            DateTime.subtractDuration(DateTime.makeUnsafe(String(cursor)), changesOverlap),
          );
          const rows = yield* forEachParent(recentCampaigns(context), (campaignId) =>
            readActivity(context, campaignId, since),
          );
          return { rows, cursor: now };
        }),
    }),
  });

export const makeRecipients = (context: ResourceContext) =>
  Resource.entity({
    name: "campaign_recipients",
    rowSchema: RecipientSchema,
    version: "readAt",
    ...campaignReport(context, (campaignId) =>
      context.client
        .list(Schema.Struct(RecipientFields), `/reports/${campaignId}/sent-to`, {
          items: "sent_to",
        })
        .pipe(
          Effect.map((items) =>
            items.map((item) => ({ key: `${campaignId}:${item.email_id}`, ...item })),
          ),
        ),
    ),
  });

export const makeUnsubscribes = (context: ResourceContext) =>
  Resource.entity({
    name: "campaign_unsubscribes",
    rowSchema: UnsubscribeSchema,
    version: "readAt",
    ...campaignReport(context, (campaignId) =>
      context.client
        .list(Schema.Struct(UnsubscribeFields), `/reports/${campaignId}/unsubscribed`, {
          items: "unsubscribes",
        })
        .pipe(
          Effect.map((items) =>
            items.map((item) => ({ key: `${campaignId}:${item.email_id}`, ...item })),
          ),
        ),
    ),
  });

export const makeLinks = (context: ResourceContext) =>
  Resource.entity({
    name: "campaign_links",
    rowSchema: LinkSchema,
    version: "readAt",
    ...campaignReport(context, (campaignId) =>
      context.client
        .list(Schema.Struct(LinkFields), `/reports/${campaignId}/click-details`, {
          items: "urls_clicked",
        })
        .pipe(
          Effect.map((items) =>
            items.map((item) => ({ key: `${campaignId}:${item.id}`, ...item })),
          ),
        ),
    ),
  });

export const makeDomainPerformance = (context: ResourceContext) =>
  Resource.entity({
    name: "campaign_domain_performance",
    rowSchema: DomainPerformanceSchema,
    version: "readAt",
    ...campaignReport(context, (campaignId) =>
      context.client
        .list(Schema.Struct(DomainPerformanceFields), `/reports/${campaignId}/domain-performance`, {
          items: "domains",
        })
        .pipe(
          Effect.map((items) =>
            items.map((item) => ({
              key: `${campaignId}:${item.domain}`,
              campaign_id: campaignId,
              ...item,
            })),
          ),
        ),
    ),
  });

export const makeCampaignLocations = (context: ResourceContext) =>
  Resource.entity({
    name: "campaign_locations",
    rowSchema: CampaignLocationSchema,
    version: "readAt",
    ...campaignReport(context, (campaignId) =>
      context.client
        .list(Schema.Struct(CampaignLocationFields), `/reports/${campaignId}/locations`, {
          items: "locations",
        })
        .pipe(
          Effect.map((items) =>
            items.map((item) => ({
              key: `${campaignId}:${item.country_code}:${item.region}`,
              campaign_id: campaignId,
              ...item,
            })),
          ),
        ),
    ),
  });

export const makeProductActivity = (context: ResourceContext) =>
  Resource.entity({
    name: "campaign_product_activity",
    rowSchema: ProductActivitySchema,
    version: "readAt",
    ...campaignReport(context, (campaignId) =>
      context.client
        .list(
          Schema.Struct(ProductActivityFields),
          `/reports/${campaignId}/ecommerce-product-activity`,
          { items: "products" },
        )
        .pipe(
          Effect.map((items) =>
            items.map((item) => ({
              key: `${campaignId}:${item.sku}`,
              campaign_id: campaignId,
              ...item,
            })),
          ),
        ),
    ),
  });
