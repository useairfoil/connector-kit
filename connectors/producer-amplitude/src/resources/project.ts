import { Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option, Schema, Stream } from "effect";

import type { AmplitudeClientService, Request } from "../client/client";

import { AgentSessionPageSchema, AgentSessionSchema } from "../schemas/agents";
import {
  AnnotationCategoryFields,
  AnnotationCategorySchema,
  AnnotationFields,
  AnnotationSchema,
} from "../schemas/annotations";
import { CohortFields, CohortSchema } from "../schemas/cohorts";
import { LookupTableFields, LookupTableSchema } from "../schemas/lookup";
import { EventTotalFields, EventTotalSchema } from "../schemas/reports";
import {
  EventCategoryFields,
  EventCategorySchema,
  EventPropertyFields,
  EventPropertySchema,
  EventTypeFields,
  EventTypeSchema,
  GroupPropertyFields,
  GroupPropertySchema,
  UserPropertyFields,
  UserPropertySchema,
} from "../schemas/taxonomy";
import { DAY, daily, hourly, snapshot } from "./shared";

const data = <A>(client: AmplitudeClientService, item: Schema.Decoder<A>, request: Request) =>
  client
    .json(Schema.Struct({ data: Schema.Array(item) }), request)
    .pipe(Effect.map((body) => body.data));

const taxonomy = <A>(
  client: AmplitudeClientService,
  item: Schema.Decoder<A>,
  path: string,
  params?: Request["params"],
) => data(client, item, { api: "analytics", path: `/api/2/taxonomy/${path}`, params });

export const makeProjectResources = Effect.fnUntraced(function* (
  client: AmplitudeClientService,
  groupTypes: ReadonlyArray<string>,
) {
  const eventProperty = Schema.Struct(EventPropertyFields);
  const groupProperty = Schema.Struct(GroupPropertyFields);

  // Shared properties come without an event type, the rest one call per event.
  const eventProperties = taxonomy(
    client,
    Schema.Struct({ event_type: EventTypeFields.event_type }),
    "event",
  ).pipe(
    Effect.flatMap((events) =>
      Effect.forEach([undefined, ...events.map((event) => event.event_type)], (event_type) =>
        taxonomy(client, eventProperty, "event-property", { event_type }),
      ),
    ),
    Effect.map((pages) =>
      pages.flat().map((row) => ({ id: `${row.event_type ?? ""}:${row.event_property}`, ...row })),
    ),
  );

  const groupProperties = Effect.forEach([undefined, ...groupTypes], (group_type) =>
    taxonomy(client, groupProperty, "group-property", { group_type }),
  ).pipe(
    Effect.map((pages) =>
      pages.flat().map((row) => ({ id: `${row.group_type ?? ""}:${row.group_property}`, ...row })),
    ),
  );

  // Amplitude keeps sessions 14 or 30 days, by plan, and refuses a start
  // outside that. 13 days stays inside on every plan.
  const agentSessions = DateTime.now.pipe(
    Effect.flatMap((now) => {
      const end = DateTime.toEpochMillis(now);
      return Stream.paginate(Option.none<string>(), (token) =>
        client
          .json(AgentSessionPageSchema, {
            api: "agents",
            path: "/v1/agent-analytics/export/sessions",
            params: {
              start_time: new Date(end - 13 * DAY).toISOString(),
              end_time: new Date(end).toISOString(),
              page_size: 200,
              sort_order: "asc",
              page_token: Option.getOrUndefined(token),
            },
          })
          .pipe(
            Effect.map(
              (page) =>
                [
                  page.sessions.map(({ session, human_review }) => ({ ...session, human_review })),
                  Option.map(Option.fromUndefinedOr(page.next_page_token), Option.some),
                ] as const,
            ),
          ),
      ).pipe(Stream.runCollect);
    }),
  );

  return [
    Resource.entity({
      name: "event_totals",
      rowSchema: EventTotalSchema,
      version: "readAt",
      ...(yield* snapshot(
        data(client, Schema.Struct(EventTotalFields), {
          api: "analytics",
          path: "/api/2/events/list",
        }),
        daily,
      )),
    }),
    Resource.entity({
      name: "annotations",
      rowSchema: AnnotationSchema,
      version: "readAt",
      ...(yield* snapshot(
        data(client, Schema.Struct(AnnotationFields), {
          api: "analytics",
          path: "/api/3/annotations",
        }),
        hourly,
      )),
    }),
    Resource.entity({
      name: "annotation_categories",
      rowSchema: AnnotationCategorySchema,
      version: "readAt",
      ...(yield* snapshot(
        data(client, Schema.Struct(AnnotationCategoryFields), {
          api: "analytics",
          path: "/api/3/annotation-categories",
        }),
        hourly,
      )),
    }),
    Resource.entity({
      name: "event_types",
      rowSchema: EventTypeSchema,
      version: "readAt",
      ...(yield* snapshot(
        taxonomy(client, Schema.Struct(EventTypeFields), "event", { showDeleted: true }),
        daily,
      )),
    }),
    Resource.entity({
      name: "event_categories",
      rowSchema: EventCategorySchema,
      version: "readAt",
      ...(yield* snapshot(taxonomy(client, Schema.Struct(EventCategoryFields), "category"), daily)),
    }),
    Resource.entity({
      name: "event_properties",
      rowSchema: EventPropertySchema,
      version: "readAt",
      ...(yield* snapshot(eventProperties, daily)),
    }),
    Resource.entity({
      name: "user_properties",
      rowSchema: UserPropertySchema,
      version: "readAt",
      ...(yield* snapshot(
        taxonomy(client, Schema.Struct(UserPropertyFields), "user-property", { showDeleted: true }),
        daily,
      )),
    }),
    Resource.entity({
      name: "group_properties",
      rowSchema: GroupPropertySchema,
      version: "readAt",
      ...(yield* snapshot(groupProperties, daily)),
    }),
    Resource.entity({
      name: "cohorts",
      rowSchema: CohortSchema,
      version: "readAt",
      ...(yield* snapshot(
        client
          .json(Schema.Struct({ cohorts: Schema.Array(Schema.Struct(CohortFields)) }), {
            api: "analytics",
            path: "/api/3/cohorts",
          })
          .pipe(Effect.map((body) => body.cohorts)),
        hourly,
      )),
    }),
    Resource.entity({
      name: "lookup_tables",
      rowSchema: LookupTableSchema,
      version: "readAt",
      ...(yield* snapshot(
        // A plain array, unlike the other lists.
        client.json(Schema.Array(Schema.Struct(LookupTableFields)), {
          api: "data",
          path: "/api/3/lookup_table",
        }),
        daily,
      )),
    }),
    Resource.entity({
      name: "agent_sessions",
      rowSchema: AgentSessionSchema,
      version: "readAt",
      ...(yield* snapshot(agentSessions, daily)),
    }),
  ];
});
