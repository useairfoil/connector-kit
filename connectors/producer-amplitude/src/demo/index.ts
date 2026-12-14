import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { AgentSessionSchema } from "../schemas/agents";
import { AnnotationCategorySchema, AnnotationSchema } from "../schemas/annotations";
import { CohortMemberSchema, CohortSchema } from "../schemas/cohorts";
import { EventSchema } from "../schemas/events";
import {
  DeploymentSchema,
  ExperimentSchema,
  FlagSchema,
  FlagVersionSchema,
  HoldoutSchema,
  MutexGroupSchema,
} from "../schemas/experiment";
import { LookupTableSchema } from "../schemas/lookup";
import {
  DailySessionLengthSchema,
  DailyUsageSchema,
  DailyUserCompositionSchema,
  EventTotalSchema,
  RevenueLtvSchema,
} from "../schemas/reports";
import {
  EventCategorySchema,
  EventPropertySchema,
  EventTypeSchema,
  GroupPropertySchema,
  UserPropertySchema,
} from "../schemas/taxonomy";
import { accountRows } from "./account";
import { setupRows } from "./setup";

export const demo = Demo.define({
  name: "producer-amplitude",
  setup: {
    tables: [
      Demo.table({ name: "event_totals", rowSchema: EventTotalSchema, version: "readAt" }),
      Demo.table({ name: "daily_usage", rowSchema: DailyUsageSchema, version: "readAt" }),
      Demo.table({
        name: "daily_user_composition",
        rowSchema: DailyUserCompositionSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "daily_session_lengths",
        rowSchema: DailySessionLengthSchema,
        version: "readAt",
      }),
      Demo.table({ name: "revenue_ltv", rowSchema: RevenueLtvSchema, version: "readAt" }),
      Demo.table({ name: "annotations", rowSchema: AnnotationSchema, version: "readAt" }),
      Demo.table({
        name: "annotation_categories",
        rowSchema: AnnotationCategorySchema,
        version: "readAt",
      }),
      Demo.table({ name: "event_types", rowSchema: EventTypeSchema, version: "readAt" }),
      Demo.table({ name: "event_categories", rowSchema: EventCategorySchema, version: "readAt" }),
      Demo.table({ name: "event_properties", rowSchema: EventPropertySchema, version: "readAt" }),
      Demo.table({ name: "user_properties", rowSchema: UserPropertySchema, version: "readAt" }),
      Demo.table({ name: "group_properties", rowSchema: GroupPropertySchema, version: "readAt" }),
      Demo.table({ name: "cohorts", rowSchema: CohortSchema, version: "readAt" }),
      Demo.table({ name: "lookup_tables", rowSchema: LookupTableSchema, version: "readAt" }),
      Demo.table({ name: "flags", rowSchema: FlagSchema, version: "readAt" }),
      Demo.table({ name: "experiments", rowSchema: ExperimentSchema, version: "readAt" }),
      Demo.table({ name: "holdouts", rowSchema: HoldoutSchema, version: "readAt" }),
      Demo.table({ name: "mutex_groups", rowSchema: MutexGroupSchema, version: "readAt" }),
      Demo.table({ name: "deployments", rowSchema: DeploymentSchema, version: "readAt" }),
      Demo.table({ name: "flag_versions", rowSchema: FlagVersionSchema, version: "createdAt" }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({ name: "events", rowSchema: EventSchema, version: "server_upload_time" }),
      Demo.table({ name: "agent_sessions", rowSchema: AgentSessionSchema, version: "readAt" }),
      Demo.table({ name: "cohort_members", rowSchema: CohortMemberSchema, version: "readAt" }),
    ],
    rows: accountRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
