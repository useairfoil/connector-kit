import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  BreakPolicyFields,
  BreakPolicySchema,
  BreakTypeFields,
  BreakTypeSchema,
  KioskBadgeFields,
  KioskBadgeSchema,
  LeaveAccrualSchema,
  LeaveBalanceSchema,
  LeaveRequestSchema,
  LeaveTypeFields,
  LeaveTypeSchema,
  ScheduleFields,
  ScheduleSchema,
  ShiftAssignmentSchema,
  ShiftInputFields,
  ShiftInputSchema,
  TimeCardSchema,
  TimeEntrySchema,
  UnassignedShiftSchema,
} from "../schemas/time";
import { type ResourceContext, snapshot, sorted } from "./shared";

export const makeLeaveTypes = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "leave_types",
    rowSchema: LeaveTypeSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(LeaveTypeFields), "/leave-types/"))),
  });
});

export const makeLeaveRequests = (context: ResourceContext) =>
  Resource.entity({
    name: "leave_requests",
    rowSchema: LeaveRequestSchema,
    version: "updated_at",
    ...sorted(context, LeaveRequestSchema, "/leave-requests/"),
  });

export const makeLeaveBalances = (context: ResourceContext) =>
  Resource.entity({
    name: "leave_balances",
    rowSchema: LeaveBalanceSchema,
    version: "updated_at",
    ...sorted(context, LeaveBalanceSchema, "/leave-balances/"),
  });

export const makeLeaveAccruals = (context: ResourceContext) =>
  Resource.entity({
    name: "leave_accruals",
    rowSchema: LeaveAccrualSchema,
    version: "updated_at",
    ...sorted(context, LeaveAccrualSchema, "/leave-accruals/"),
  });

export const makeBreakPolicies = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "break_policies",
    rowSchema: BreakPolicySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(BreakPolicyFields), "/break-policies/"))),
  });
});

export const makeBreakTypes = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "break_types",
    rowSchema: BreakTypeSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(BreakTypeFields), "/break-types/"))),
  });
});

export const makeSchedules = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "schedules",
    rowSchema: ScheduleSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(ScheduleFields), "/schedules/"))),
  });
});

export const makeShiftInputs = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "shift_inputs",
    rowSchema: ShiftInputSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(ShiftInputFields), "/shift-inputs/"))),
  });
});

export const makeKioskBadges = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "kiosk_badges",
    rowSchema: KioskBadgeSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(KioskBadgeFields), "/kiosk-badges/"))),
  });
});

export const makeTimeCards = (context: ResourceContext) =>
  Resource.entity({
    name: "time_cards",
    rowSchema: TimeCardSchema,
    version: "updated_at",
    ...sorted(context, TimeCardSchema, "/time-cards/"),
  });

export const makeShiftAssignments = (context: ResourceContext) =>
  Resource.entity({
    name: "shift_assignments",
    rowSchema: ShiftAssignmentSchema,
    version: "updated_at",
    ...sorted(context, ShiftAssignmentSchema, "/shiftassignments/"),
  });

export const makeUnassignedShifts = (context: ResourceContext) =>
  Resource.entity({
    name: "unassigned_shifts",
    rowSchema: UnassignedShiftSchema,
    version: "updated_at",
    ...sorted(context, UnassignedShiftSchema, "/unassignedshifts/"),
  });

export const makeTimeEntries = (context: ResourceContext) =>
  Resource.entity({
    name: "time_entries",
    rowSchema: TimeEntrySchema,
    version: "updated_at",
    ...sorted(context, TimeEntrySchema, "/time-entries/"),
  });
