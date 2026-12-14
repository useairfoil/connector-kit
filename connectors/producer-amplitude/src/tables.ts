import type { Schema } from "effect";

import { AgentSessionSchema } from "./schemas/agents";
import { AnnotationCategorySchema, AnnotationSchema } from "./schemas/annotations";
import { CohortMemberSchema, CohortSchema } from "./schemas/cohorts";
import { EventSchema } from "./schemas/events";
import {
  DeploymentSchema,
  ExperimentSchema,
  FlagSchema,
  FlagVersionSchema,
  HoldoutSchema,
  MutexGroupSchema,
} from "./schemas/experiment";
import { LookupTableSchema } from "./schemas/lookup";
import {
  DailySessionLengthSchema,
  DailyUsageSchema,
  DailyUserCompositionSchema,
  EventTotalSchema,
  RevenueLtvSchema,
} from "./schemas/reports";
import {
  EventCategorySchema,
  EventPropertySchema,
  EventTypeSchema,
  GroupPropertySchema,
  UserPropertySchema,
} from "./schemas/taxonomy";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  events: EventSchema,
  event_totals: EventTotalSchema,
  daily_usage: DailyUsageSchema,
  daily_user_composition: DailyUserCompositionSchema,
  daily_session_lengths: DailySessionLengthSchema,
  revenue_ltv: RevenueLtvSchema,
  annotations: AnnotationSchema,
  annotation_categories: AnnotationCategorySchema,
  event_types: EventTypeSchema,
  event_categories: EventCategorySchema,
  event_properties: EventPropertySchema,
  user_properties: UserPropertySchema,
  group_properties: GroupPropertySchema,
  cohorts: CohortSchema,
  cohort_members: CohortMemberSchema,
  lookup_tables: LookupTableSchema,
  flags: FlagSchema,
  experiments: ExperimentSchema,
  holdouts: HoldoutSchema,
  mutex_groups: MutexGroupSchema,
  deployments: DeploymentSchema,
  flag_versions: FlagVersionSchema,
  agent_sessions: AgentSessionSchema,
};
