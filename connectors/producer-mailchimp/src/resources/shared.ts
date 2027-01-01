import { type ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema } from "effect";
import { createHash } from "node:crypto";

import type { MailchimpClientService } from "../client/client";

export const hourly = Duration.hours(1);
export const daily = Duration.days(1);

const IdSchema = Schema.Struct({ id: Schema.String });

export type ResourceContext = {
  readonly client: MailchimpClientService;
  /** Days after a send that a campaign's reports are read again. */
  readonly lookbackDays: number;
  /** Every audience ID, oldest first. */
  readonly lists: Effect.Effect<ReadonlyArray<string>, ConnectorError>;
  readonly stores: Effect.Effect<ReadonlyArray<string>, ConnectorError>;
};

export const makeContext = (
  client: MailchimpClientService,
  lookbackDays: number,
): ResourceContext => ({
  client,
  lookbackDays,
  lists: client
    .list(IdSchema, "/lists", {
      items: "lists",
      params: { fields: "lists.id", sort_field: "date_created", sort_dir: "ASC" },
    })
    .pipe(Effect.map((lists) => lists.map((list) => list.id))),
  stores: client
    .list(IdSchema, "/ecommerce/stores", { items: "stores", params: { fields: "stores.id" } })
    .pipe(Effect.map((stores) => stores.map((store) => store.id))),
});

export const forEachParent = <Parent, Row>(
  parents: Effect.Effect<ReadonlyArray<Parent>, ConnectorError>,
  read: (parent: Parent) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  parents.pipe(
    Effect.flatMap((items) => Effect.forEach(items, read)),
    Effect.map((rows) => rows.flat()),
  );

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(
      JSON.stringify(rows, (_, value) =>
        typeof value === "bigint" ? `${value}` : value instanceof Map ? [...value] : value,
      ),
    )
    .digest("hex");

/**
 * Lists without a "changed since" filter are read in full. All rows of one
 * read share `readAt`. A list that didn't change since the last read sends
 * nothing, so the rows keep their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Duration = hourly,
) {
  const sent = yield* Ref.make(Option.none<string>());
  return {
    check: read.pipe(Effect.asVoid),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval,
      fetch: () =>
        Effect.gen(function* () {
          const rows = yield* read;
          const readAt = yield* DateTime.nowAsDate;
          const next = hash(rows);
          // Saved before the rows are ingested. A failed ingest parks the
          // resource until restart, which clears this, so no change is lost.
          const previous = yield* Ref.getAndSet(sent, Option.some(next));
          return {
            rows: Option.contains(previous, next) ? [] : rows.map((row) => ({ ...row, readAt })),
            cursor: yield* Cursor.nowIsoDateTime,
          };
        }),
    }),
  };
});

/** Sent campaigns, by send time. */
export const sentCampaigns = (
  { client }: ResourceContext,
  params: Readonly<Record<string, string | number>>,
) =>
  client
    .list(IdSchema, "/campaigns", {
      items: "campaigns",
      params: {
        status: "sent",
        fields: "campaigns.id",
        sort_field: "send_time",
        sort_dir: "ASC",
        ...params,
      },
    })
    .pipe(Effect.map((campaigns) => campaigns.map((campaign) => campaign.id)));

/** Campaigns sent in the last `lookbackDays`. */
export const recentCampaigns = (context: ResourceContext) =>
  DateTime.now.pipe(
    Effect.flatMap((now) =>
      sentCampaigns(context, {
        since_send_time: DateTime.formatIso(
          DateTime.subtractDuration(now, Duration.days(context.lookbackDays)),
        ),
      }),
    ),
  );

/** The campaign at `offset` among those sent before `cutoff`, oldest first. */
export const campaignAt = ({ client }: ResourceContext, offset: number, cutoff: string) =>
  client
    .page(IdSchema, "/campaigns", {
      items: "campaigns",
      offset,
      params: {
        status: "sent",
        fields: "campaigns.id",
        sort_field: "send_time",
        sort_dir: "ASC",
        before_send_time: cutoff,
        count: 1,
      },
    })
    .pipe(Effect.map(([campaign]) => campaign?.id));

/** Runs `read` on the newest sent campaign, if there is one. */
export const checkLatestCampaign = <A>(
  context: ResourceContext,
  read: (campaignId: string) => Effect.Effect<A, ConnectorError>,
) =>
  sentCampaigns(context, { count: 1, sort_dir: "DESC" }).pipe(
    Effect.flatMap((ids) => Effect.forEach(ids, read)),
    Effect.asVoid,
  );

/**
 * Report tables read per campaign. Backfill reads every campaign sent before
 * the cutoff, one per page. Changes read campaigns sent in the last
 * `lookbackDays` once a day, since report numbers keep moving after a send.
 */
export const campaignReport = <Row extends object>(
  context: ResourceContext,
  read: (campaignId: string) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) => {
  const withReadAt = (rows: ReadonlyArray<Row>) =>
    DateTime.nowAsDate.pipe(Effect.map((readAt) => rows.map((row) => ({ ...row, readAt }))));
  return {
    check: checkLatestCampaign(context, read),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const offset = typeof pageCursor === "number" ? pageCursor : 0;
          const campaignId = yield* campaignAt(context, offset, String(cutoff));
          if (campaignId === undefined) return { rows: [], hasMore: false };
          return {
            rows: yield* read(campaignId).pipe(Effect.flatMap(withReadAt)),
            nextPageCursor: offset + 1,
            hasMore: true,
          };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: daily,
      fetch: () =>
        Effect.gen(function* () {
          const rows = yield* forEachParent(recentCampaigns(context), read);
          return { rows: yield* withReadAt(rows), cursor: yield* Cursor.nowIsoDateTime };
        }),
    }),
  };
};
