import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Schema } from "effect";

import { pageSize } from "../client/client";
import {
  AbuseReportFields,
  AbuseReportSchema,
  GrowthHistoryFields,
  GrowthHistorySchema,
  InterestCategoryFields,
  InterestCategorySchema,
  InterestFields,
  InterestSchema,
  ListActivityFields,
  ListActivitySchema,
  ListEmailClientFields,
  ListEmailClientSchema,
  ListFields,
  ListLocationFields,
  ListLocationSchema,
  ListSchema,
  MemberFields,
  MemberSchema,
  MergeFieldFields,
  MergeFieldSchema,
  SegmentFields,
  SegmentMemberFields,
  SegmentMemberSchema,
  SegmentSchema,
  SignupFormFields,
  SignupFormSchema,
  WebhookFields,
  WebhookSchema,
} from "../schemas/audiences";
import { daily, forEachParent, type ResourceContext, snapshot } from "./shared";

const MemberApiSchema = Schema.Struct(MemberFields);
type Member = typeof MemberApiSchema.Type;

const toMemberRow = (member: Member) => ({ key: `${member.list_id}:${member.id}`, ...member });

// A member can commit after a later one was read, with an older
// `last_changed`, so each read starts a bit early.
const changesOverlap = Duration.minutes(5);

export const makeMembers = ({ client, lists }: ResourceContext) => {
  const path = (listId: string) => `/lists/${listId}/members`;
  return Resource.entity({
    name: "list_members",
    rowSchema: MemberSchema,
    version: "last_changed",
    check: forEachParent(lists, (listId) =>
      client.page(MemberApiSchema, path(listId), {
        items: "members",
        offset: 0,
        params: { count: 1 },
      }),
    ).pipe(Effect.asVoid),
    // One page of one audience at a time. The cursor is `<audience index>:<offset>`.
    // New members sort last by opt-in time, so pages don't shift while we read.
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor }) =>
        Effect.gen(function* () {
          const [index = 0, offset = 0] =
            typeof pageCursor === "string" ? pageCursor.split(":").map(Number) : [];
          const listId = (yield* lists)[index];
          if (listId === undefined) return { rows: [], hasMore: false };
          const members = yield* client.page(MemberApiSchema, path(listId), {
            items: "members",
            offset,
            params: { sort_field: "timestamp_opt", sort_dir: "ASC" },
          });
          return {
            rows: members.map(toMemberRow),
            nextPageCursor:
              members.length < pageSize ? `${index + 1}:0` : `${index}:${offset + pageSize}`,
            hasMore: true,
          };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: Duration.minutes(5),
      // The first cursor is the backfill cutoff.
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* Cursor.nowIsoDateTime;
          const since = DateTime.formatIso(
            DateTime.subtractDuration(DateTime.makeUnsafe(String(cursor)), changesOverlap),
          );
          const members = yield* forEachParent(lists, (listId) =>
            client.list(MemberApiSchema, path(listId), {
              items: "members",
              params: { since_last_changed: since },
            }),
          );
          return { rows: members.map(toMemberRow), cursor: now };
        }),
    }),
  });
};

export const makeLists = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "lists",
    rowSchema: ListSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(ListFields), "/lists", { items: "lists" }))),
  });
});

const MergeFieldApiSchema = Schema.Struct(MergeFieldFields);

export const makeMergeFields = Effect.fnUntraced(function* ({ client, lists }: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client
      .list(MergeFieldApiSchema, `/lists/${listId}/merge-fields`, { items: "merge_fields" })
      .pipe(
        Effect.map((fields) =>
          fields.map((item) => ({ key: `${item.list_id}:${item.merge_id}`, ...item })),
        ),
      ),
  );
  return Resource.entity({
    name: "merge_fields",
    rowSchema: MergeFieldSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

const InterestCategoryApiSchema = Schema.Struct(InterestCategoryFields);
const InterestApiSchema = Schema.Struct(InterestFields);

const interestCategories = ({ client, lists }: ResourceContext) =>
  forEachParent(lists, (listId) =>
    client.list(InterestCategoryApiSchema, `/lists/${listId}/interest-categories`, {
      items: "categories",
    }),
  );

export const makeInterestCategories = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "interest_categories",
    rowSchema: InterestCategorySchema,
    version: "readAt",
    ...(yield* snapshot(interestCategories(context))),
  });
});

export const makeInterests = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = forEachParent(interestCategories(context), (category) =>
    context.client.list(
      InterestApiSchema,
      `/lists/${category.list_id}/interest-categories/${category.id}/interests`,
      { items: "interests" },
    ),
  );
  return Resource.entity({
    name: "interests",
    rowSchema: InterestSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

const SegmentApiSchema = Schema.Struct(SegmentFields);
const SegmentMemberApiSchema = Schema.Struct(SegmentMemberFields);

const segments = ({ client, lists }: ResourceContext) =>
  forEachParent(lists, (listId) =>
    client.list(SegmentApiSchema, `/lists/${listId}/segments`, { items: "segments" }),
  );

export const makeSegments = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = segments(context).pipe(
    Effect.map((items) => items.map((item) => ({ key: `${item.list_id}:${item.id}`, ...item }))),
  );
  return Resource.entity({
    name: "segments",
    rowSchema: SegmentSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeSegmentMembers = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = forEachParent(segments(context), (segment) =>
    context.client
      .list(SegmentMemberApiSchema, `/lists/${segment.list_id}/segments/${segment.id}/members`, {
        items: "members",
        params: { fields: "members.id,members.email_address,members.status,members.list_id" },
      })
      .pipe(
        Effect.map((members) =>
          members.map((member) => ({
            key: `${segment.list_id}:${segment.id}:${member.id}`,
            segment_id: segment.id,
            ...member,
          })),
        ),
      ),
  );
  return Resource.entity({
    name: "segment_members",
    rowSchema: SegmentMemberSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeSignupForms = Effect.fnUntraced(function* ({ client, lists }: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client.list(Schema.Struct(SignupFormFields), `/lists/${listId}/signup-forms`, {
      items: "signup_forms",
    }),
  );
  return Resource.entity({
    name: "signup_forms",
    rowSchema: SignupFormSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

/** Mailchimp suggests a secret in the webhook URL, so we keep only the origin and path. */
const withoutQuery = (url: string) => {
  const parsed = URL.parse(url);
  return parsed === null ? "" : `${parsed.origin}${parsed.pathname}`;
};

export const makeWebhooks = Effect.fnUntraced(function* ({ client, lists }: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client
      .list(Schema.Struct(WebhookFields), `/lists/${listId}/webhooks`, { items: "webhooks" })
      .pipe(Effect.map((hooks) => hooks.map((hook) => ({ ...hook, url: withoutQuery(hook.url) })))),
  );
  return Resource.entity({
    name: "list_webhooks",
    rowSchema: WebhookSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeGrowthHistory = Effect.fnUntraced(function* ({ client, lists }: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client
      .list(Schema.Struct(GrowthHistoryFields), `/lists/${listId}/growth-history`, {
        items: "history",
      })
      .pipe(
        Effect.map((months) =>
          months.map((month) => ({ key: `${listId}:${month.month}`, ...month })),
        ),
      ),
  );
  return Resource.entity({
    name: "list_growth_history",
    rowSchema: GrowthHistorySchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeListActivity = Effect.fnUntraced(function* ({ client, lists }: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client
      .list(Schema.Struct(ListActivityFields), `/lists/${listId}/activity`, { items: "activity" })
      .pipe(
        Effect.map((days) =>
          days.map((day) => ({ key: `${listId}:${day.day}`, list_id: listId, ...day })),
        ),
      ),
  );
  return Resource.entity({
    name: "list_activity",
    rowSchema: ListActivitySchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeListLocations = Effect.fnUntraced(function* ({ client, lists }: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client
      .list(Schema.Struct(ListLocationFields), `/lists/${listId}/locations`, { items: "locations" })
      .pipe(
        Effect.map((locations) =>
          locations.map((location) => ({
            key: `${listId}:${location.cc}`,
            list_id: listId,
            ...location,
          })),
        ),
      ),
  );
  return Resource.entity({
    name: "list_locations",
    rowSchema: ListLocationSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeListEmailClients = Effect.fnUntraced(function* ({
  client,
  lists,
}: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client
      .list(Schema.Struct(ListEmailClientFields), `/lists/${listId}/clients`, { items: "clients" })
      .pipe(
        Effect.map((clients) =>
          clients.map((item) => ({ key: `${listId}:${item.client}`, list_id: listId, ...item })),
        ),
      ),
  );
  return Resource.entity({
    name: "list_email_clients",
    rowSchema: ListEmailClientSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeAbuseReports = Effect.fnUntraced(function* ({ client, lists }: ResourceContext) {
  const read = forEachParent(lists, (listId) =>
    client
      .list(Schema.Struct(AbuseReportFields), `/lists/${listId}/abuse-reports`, {
        items: "abuse_reports",
      })
      .pipe(
        Effect.map((reports) =>
          reports.map((report) => ({ key: `${listId}:${report.id}`, ...report })),
        ),
      ),
  );
  return Resource.entity({
    name: "abuse_reports",
    rowSchema: AbuseReportSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});
