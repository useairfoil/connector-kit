import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema, Struct } from "effect";

import {
  ShiftFields,
  ShiftRateFields,
  ShiftRateSchema,
  ShiftSchema,
  TimeOffEntitlementFields,
  TimeOffEntitlementSchema,
  TimeOffEventFields,
  TimeOffEventSchema,
  TimeOffFields,
  TimeOffPolicyAssignmentFields,
  TimeOffPolicyAssignmentSchema,
  TimeOffPolicyFields,
  TimeOffPolicySchema,
  TimeOffSchema,
  TimesheetFields,
  TimesheetSchema,
} from "../schemas/time";
import {
  dateRange,
  day,
  incremental,
  perParentRows,
  perParentSnapshot,
  type ResourceContext,
  snapshot,
  window,
} from "./shared";
import { people } from "./workforce";

const TimeOffEntitlementApiSchema = Schema.Struct(TimeOffEntitlementFields).mapFields(
  Struct.omit(["hris_profile_id"]),
);

export const makeTimeOffs = ({ client }: ResourceContext) =>
  Resource.entity({
    name: "time_offs",
    rowSchema: TimeOffSchema,
    version: "updated_at",
    ...incremental(
      {
        client,
        item: Schema.Struct(TimeOffFields),
        path: "/time_offs",
        request: {
          // Deleted requests come back with status `DELETED`.
          params: { include_deleted_time_offs: true },
          paging: { kind: "cursor", param: "next", sizeParam: "page_size", size: 200 },
        },
      },
      (from, to) => ({
        ...Option.match(from, { onNone: () => ({}), onSome: (at) => ({ updated_start_date: at }) }),
        ...Option.match(to, { onNone: () => ({}), onSome: (at) => ({ updated_end_date: at }) }),
      }),
    ),
  });

const timeOffPolicies = ({ client }: ResourceContext) =>
  client.list(Schema.Struct(TimeOffPolicyFields), "/time-offs/policy", {
    paging: { kind: "cursor", param: "next", sizeParam: "page_size", size: 50 },
  });

export const makeTimeOffPolicies = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "time_off_policies",
    rowSchema: TimeOffPolicySchema,
    version: "readAt",
    ...(yield* snapshot(timeOffPolicies(context))),
  });
});

export const makeTimeOffPolicyAssignments = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(timeOffPolicies(context), (policy) =>
    context.client
      .listIfFound(
        Schema.Struct(TimeOffPolicyAssignmentFields).mapFields(Struct.omit(["key", "policy_id"])),
        `/time-offs/policy/${policy.id}/assignments`,
        { paging: { kind: "cursor", param: "next", sizeParam: "page_size", size: 100 } },
      )
      .pipe(
        Effect.map((rows) =>
          rows.map((row) => ({
            ...row,
            key: `${policy.id}:${row.hris_profile_id ?? row.email}`,
            policy_id: policy.id,
          })),
        ),
      ),
  );
  return Resource.entity({
    name: "time_off_policy_assignments",
    rowSchema: TimeOffPolicyAssignmentSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeTimesheets = Effect.fnUntraced(function* ({
  client,
  lookbackDays,
}: ResourceContext) {
  return Resource.entity({
    name: "timesheets",
    rowSchema: TimesheetSchema,
    version: "readTime",
    ...(yield* window(
      {
        client,
        item: Schema.Struct(TimesheetFields),
        path: "/timesheets",
        request: { paging: { kind: "offset", size: 100 } },
      },
      lookbackDays,
      // By submit date.
      dateRange,
    )),
  });
});

export const makeTimeOffEntitlements = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(people(context), (person) =>
    context.client
      .listIfFound(TimeOffEntitlementApiSchema, `/time_offs/profile/${person.id}/entitlements`, {
        itemsIn: "entitlements",
      })
      .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, hris_profile_id: person.id })))),
  );
  return Resource.entity({
    name: "time_off_entitlements",
    rowSchema: TimeOffEntitlementSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeTimeOffEvents = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(people(context), (person) =>
    context.client.listIfFound(Schema.Struct(TimeOffEventFields), "/time_offs/time-off-events", {
      params: { hris_profile_id: person.id },
    }),
  );
  return Resource.entity({
    name: "time_off_events",
    rowSchema: TimeOffEventSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeShifts = Effect.fnUntraced(function* ({ client, lookbackDays }: ResourceContext) {
  return Resource.entity({
    name: "time_tracking_shifts",
    rowSchema: ShiftSchema,
    version: "readTime",
    ...(yield* window(
      {
        client,
        item: Schema.Struct(ShiftFields),
        path: "/v2/time_tracking/shifts",
        request: { paging: { kind: "offset", size: 200 } },
      },
      lookbackDays,
      // By day of work.
      (from, to) => ({
        ...Option.match(from, { onNone: () => ({}), onSome: (at) => ({ from_date: day(at) }) }),
        to_date: day(to),
      }),
    )),
  });
});

export const makeShiftRates = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "time_tracking_shift_rates",
    rowSchema: ShiftRateSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(ShiftRateFields), "/v2/time_tracking/shift_rates", {
        paging: { kind: "offset", size: 200 },
      }),
    )),
  });
});
