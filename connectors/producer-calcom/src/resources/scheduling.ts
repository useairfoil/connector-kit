import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema } from "effect";

import {
  OutOfOfficeFields,
  OutOfOfficeSchema,
  ScheduleFields,
  ScheduleSchema,
} from "../schemas/availability";
import {
  EventTypeFields,
  EventTypeHistoryFields,
  EventTypeHistorySchema,
  EventTypeSchema,
} from "../schemas/event-types";
import { ApiWebhookSchema, WebhookSchema } from "../schemas/webhooks";
import { WorkflowFields, WorkflowSchema } from "../schemas/workflows";
import { apiVersion, type ResourceContext, snapshot } from "./shared";

const EventTypeApiSchema = Schema.Struct(EventTypeFields);
const EventTypeHistoryApiSchema = Schema.Struct(EventTypeHistoryFields);
const ScheduleApiSchema = Schema.Struct(ScheduleFields);
const OutOfOfficeApiSchema = Schema.Struct(OutOfOfficeFields);
const WorkflowApiSchema = Schema.Struct(WorkflowFields);

const offset = { kind: "offset", size: 250 } as const;

/** The user's own event types, plus those of each team. */
const listEventTypes = ({ client, scope, orgPath, teams }: ResourceContext) => {
  const request = { version: apiVersion.eventTypes };
  const own = client.list(EventTypeApiSchema, "/v2/event-types", request);
  const ofTeams =
    scope === "organization"
      ? orgPath("/teams/event-types").pipe(
          Effect.flatMap((path) =>
            client.list(EventTypeApiSchema, path, {
              ...request,
              paging: offset,
            }),
          ),
        )
      : teams.pipe(
          Effect.flatMap((teams) =>
            Effect.forEach(teams, (team) =>
              client.list(EventTypeApiSchema, `/v2/teams/${team.id}/event-types`, request),
            ),
          ),
          Effect.map((lists) => lists.flat()),
        );
  return Effect.all([own, ofTeams]).pipe(Effect.map(([own, ofTeams]) => [...own, ...ofTeams]));
};

export const makeEventTypes = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "event_types",
    rowSchema: EventTypeSchema,
    version: "readAt",
    ...(yield* snapshot(listEventTypes(context))),
  });
});

/**
 * Only the owner and admins can read an event type's history. Event types the
 * user can't read it for are skipped.
 */
export const makeEventTypeHistory = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = Effect.gen(function* () {
    const lists = yield* Effect.forEach(yield* listEventTypes(context), (eventType) =>
      context.client
        .listIfAllowed(EventTypeHistoryApiSchema, `/v2/event-types/${eventType.id}/history`, {
          version: apiVersion.eventTypes,
          paging: { kind: "cursor", size: 50 },
          itemsIn: "auditLogs",
        })
        .pipe(
          Effect.map((changes) =>
            Option.getOrElse(changes, () => []).map((change) => ({
              ...change,
              eventTypeId: eventType.id,
            })),
          ),
        ),
    );
    return lists.flat();
  });
  return Resource.entity({
    name: "event_type_history",
    rowSchema: EventTypeHistorySchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

/** The user's webhooks, or the organization's. */
export const makeWebhooks = Effect.fnUntraced(function* ({
  client,
  scope,
  orgPath,
}: ResourceContext) {
  const path = scope === "organization" ? orgPath("/webhooks") : Effect.succeed("/v2/webhooks");
  const read = path.pipe(
    Effect.flatMap((path) => client.list(ApiWebhookSchema, path, { paging: offset })),
    Effect.map((webhooks) =>
      webhooks.map(({ customHeaders, ...webhook }) => ({
        ...webhook,
        customHeaderNames: (customHeaders ?? []).map((header) => header.name),
      })),
    ),
  );
  return Resource.entity({
    name: "webhooks",
    rowSchema: WebhookSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeSchedules = Effect.fnUntraced(function* ({
  client,
  scope,
  orgPath,
}: ResourceContext) {
  const read =
    scope === "organization"
      ? orgPath("/schedules").pipe(
          Effect.flatMap((path) => client.list(ScheduleApiSchema, path, { paging: offset })),
        )
      : client.list(ScheduleApiSchema, "/v2/schedules", {
          version: apiVersion.schedules,
        });
  return Resource.entity({
    name: "schedules",
    rowSchema: ScheduleSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeOutOfOffice = Effect.fnUntraced(function* ({
  client,
  scope,
  orgPath,
}: ResourceContext) {
  const path = scope === "organization" ? orgPath("/ooo") : Effect.succeed("/v2/me/ooo");
  return Resource.entity({
    name: "out_of_office",
    rowSchema: OutOfOfficeSchema,
    version: "readAt",
    ...(yield* snapshot(
      path.pipe(
        Effect.flatMap((path) => client.list(OutOfOfficeApiSchema, path, { paging: offset })),
      ),
    )),
  });
});

/** The user's own workflows. Organization scope adds every team's. */
export const makeWorkflows = Effect.fnUntraced(function* ({
  client,
  scope,
  orgPath,
  teams,
}: ResourceContext) {
  const request = { version: apiVersion.workflows, paging: offset };
  const own = client.list(WorkflowApiSchema, "/v2/workflows", request);
  const ofTeams =
    scope === "organization"
      ? teams.pipe(
          Effect.flatMap((teams) =>
            Effect.forEach(teams, (team) =>
              orgPath(`/teams/${team.id}/workflows`).pipe(
                Effect.flatMap((path) => client.list(WorkflowApiSchema, path, request)),
              ),
            ),
          ),
          Effect.map((lists) => lists.flat()),
        )
      : Effect.succeed([]);
  return Resource.entity({
    name: "workflows",
    rowSchema: WorkflowSchema,
    version: "readAt",
    ...(yield* snapshot(
      Effect.all([own, ofTeams]).pipe(Effect.map(([own, ofTeams]) => [...own, ...ofTeams])),
    )),
  });
});
