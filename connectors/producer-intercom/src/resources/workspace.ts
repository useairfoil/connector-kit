import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Schema } from "effect";

import type { IntercomClientService } from "../client/client";

import { Id } from "../schemas/shared";
import {
  ActivityLogApi,
  ActivityLogSchema,
  AdminFields,
  AdminSchema,
  AudienceFields,
  AudienceSchema,
  AwayStatusReasonFields,
  AwayStatusReasonSchema,
  BrandFields,
  BrandSchema,
  ConversationAttributeFields,
  ConversationAttributeSchema,
  DataAttributeFields,
  DataAttributeSchema,
  EmailSettingFields,
  EmailSettingSchema,
  MacroFields,
  MacroSchema,
  OfficeHoursExceptionFields,
  OfficeHoursExceptionSchema,
  OfficeHoursScheduleFields,
  OfficeHoursScheduleSchema,
  RoleFields,
  RoleSchema,
  SegmentFields,
  SegmentSchema,
  SubscriptionTypeFields,
  SubscriptionTypeSchema,
  TagFields,
  TagSchema,
  TeamFields,
  TeamMetricFields,
  TeamMetricSchema,
  TeamSchema,
  TicketStateFields,
  TicketStateSchema,
  TicketTypeApi,
  TicketTypeAttributeSchema,
  TicketTypeSchema,
} from "../schemas/workspace";
import {
  changesInterval,
  cursorDate,
  listSnapshot,
  lookBackFrom,
  perParentSnapshot,
  snapshot,
  snapshotWithWebhook,
  unixSeconds,
} from "./shared";

const TeamRef = Schema.Struct({ id: Id });
const ScheduleRef = Schema.Struct({ id: Schema.String });

export const makeAdmins = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "admins",
    rowSchema: AdminSchema,
    version: "readAt",
    ...(yield* snapshotWithWebhook(client.list(Schema.Struct(AdminFields), "/admins", "admins"))),
  });
});

export const makeTeams = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "teams",
    rowSchema: TeamSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(TeamFields), "/teams", "teams")),
  });
});

export const makeTeamMetrics = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "team_metrics",
    rowSchema: TeamMetricSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(client.list(TeamRef, "/teams", "teams"), (team) =>
      client.list(Schema.Struct(TeamMetricFields), `/teams/${team.id}/metrics`, "data").pipe(
        Effect.map((metrics) =>
          metrics.map((metric) => ({
            ...metric,
            id: `${team.id}:${metric.admin_id}`,
            team_id: team.id,
          })),
        ),
      ),
    )),
  });
});

export const makeRoles = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "roles",
    rowSchema: RoleSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(RoleFields), "/roles", "data")),
  });
});

export const makeAwayStatusReasons = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "away_status_reasons",
    rowSchema: AwayStatusReasonSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      client,
      Schema.Struct(AwayStatusReasonFields),
      "/away_status_reasons",
      "data",
    )),
  });
});

export const makeOfficeHoursSchedules = Effect.fnUntraced(function* (
  client: IntercomClientService,
) {
  return Resource.entity({
    name: "office_hours_schedules",
    rowSchema: OfficeHoursScheduleSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      client,
      Schema.Struct(OfficeHoursScheduleFields),
      "/office_hours_schedules",
      "data",
    )),
  });
});

export const makeOfficeHoursExceptions = Effect.fnUntraced(function* (
  client: IntercomClientService,
) {
  return Resource.entity({
    name: "office_hours_exceptions",
    rowSchema: OfficeHoursExceptionSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      client.list(ScheduleRef, "/office_hours_schedules", "data"),
      (schedule) =>
        client.list(
          Schema.Struct(OfficeHoursExceptionFields),
          `/office_hours_schedules/${schedule.id}/office_hours_exceptions`,
          "data",
        ),
    )),
  });
});

export const makeTags = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "tags",
    rowSchema: TagSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(TagFields), "/tags", "data")),
  });
});

export const makeSegments = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "segments",
    rowSchema: SegmentSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(SegmentFields), "/segments", "segments", {
      include_count: true,
    })),
  });
});

export const makeDataAttributes = Effect.fnUntraced(function* (client: IntercomClientService) {
  const read = client
    .list(Schema.Struct(DataAttributeFields), "/data_attributes", "data", {
      include_archived: true,
    })
    .pipe(
      Effect.map((attributes) =>
        attributes.map((attribute) => ({
          ...attribute,
          key: `${attribute.model}:${attribute.name}`,
        })),
      ),
    );
  return Resource.entity({
    name: "data_attributes",
    rowSchema: DataAttributeSchema,
    version: "readAt",
    ...(yield* snapshot(read, read)),
  });
});

export const makeConversationAttributes = Effect.fnUntraced(function* (
  client: IntercomClientService,
) {
  return Resource.entity({
    name: "conversation_attributes",
    rowSchema: ConversationAttributeSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      client,
      Schema.Struct(ConversationAttributeFields),
      "/conversations/attributes",
      "data",
      { include_archived: true },
    )),
  });
});

export const makeSubscriptionTypes = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "subscription_types",
    rowSchema: SubscriptionTypeSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      client,
      Schema.Struct(SubscriptionTypeFields),
      "/subscription_types",
      "data",
    )),
  });
});

/** Ticket types hold their attributes, so one list fills both tables. */
export const makeTicketTypes = Effect.fnUntraced(function* (client: IntercomClientService) {
  const types = client.list(TicketTypeApi, "/ticket_types", "data");
  const typeRows = types.pipe(
    Effect.map((items) =>
      items.map(({ ticket_type_attributes: _, ticket_states, ...type }) => ({
        ...type,
        ticket_state_ids: (ticket_states?.data ?? []).map(({ id }) => id),
      })),
    ),
  );
  const attributeRows = types.pipe(
    Effect.map((items) => items.flatMap((type) => type.ticket_type_attributes?.data ?? [])),
  );
  return [
    Resource.entity({
      name: "ticket_types",
      rowSchema: TicketTypeSchema,
      version: "readAt",
      ...(yield* snapshot(typeRows, typeRows)),
    }),
    Resource.entity({
      name: "ticket_type_attributes",
      rowSchema: TicketTypeAttributeSchema,
      version: "readAt",
      ...(yield* snapshot(attributeRows, attributeRows)),
    }),
  ] as const;
});

export const makeTicketStates = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "ticket_states",
    rowSchema: TicketStateSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(TicketStateFields), "/ticket_states", "data")),
  });
});

export const makeMacros = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "macros",
    rowSchema: MacroSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(MacroFields), "/macros", "data")),
  });
});

export const makeBrands = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "brands",
    rowSchema: BrandSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(BrandFields), "/brands", "data")),
  });
});

export const makeEmailSettings = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "email_settings",
    rowSchema: EmailSettingSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(EmailSettingFields), "/emails", "data")),
  });
});

export const makeAudiences = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "audiences",
    rowSchema: AudienceSchema,
    version: "readAt",
    ...(yield* snapshotWithWebhook(
      client.list(Schema.Struct(AudienceFields), "/audiences", "data"),
    )),
  });
});

export const makeActivityLogs = (client: IntercomClientService) =>
  Resource.entity({
    name: "activity_logs",
    rowSchema: ActivityLogSchema,
    version: "created_at",
    check: client
      .get(Schema.Struct({}), "/admins/activity_logs", { per_page: 1 })
      .pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const page = typeof pageCursor === "number" ? pageCursor : 1;
          const body = yield* client.get(
            Schema.Struct({
              activity_logs: Schema.Array(ActivityLogApi),
              pages: Schema.optional(
                Schema.NullOr(
                  Schema.Struct({ total_pages: Schema.optional(Schema.NullOr(Schema.Number)) }),
                ),
              ),
            }),
            "/admins/activity_logs",
            {
              created_at_before: unixSeconds(cursorDate(cutoff)),
              page,
              per_page: 250,
            },
          );
          const hasMore = page < (body.pages?.total_pages ?? 0);
          return { rows: body.activity_logs, hasMore, nextPageCursor: page + 1 };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* DateTime.nowAsDate;
          const rows = yield* client.list(
            ActivityLogApi,
            "/admins/activity_logs",
            "activity_logs",
            {
              created_at_after: unixSeconds(lookBackFrom(cursor)),
              per_page: 250,
            },
          );
          return { rows, cursor: now.toISOString() };
        }),
    }),
  });
