import type { Schema } from "effect";

import { AnnotationSchema, AnnotationTagSchema } from "./schemas/annotations";
import { CohortMemberSchema, CohortSchema } from "./schemas/cohorts";
import { EventSchema } from "./schemas/events";
import { ExperimentSchema, FeatureFlagSchema } from "./schemas/experiments";
import { LookupTableSchema, WarehouseImportSchema } from "./schemas/imports";
import { DataDefinitionSchema, DataDefinitionTagSchema } from "./schemas/lexicon";
import { GroupProfileSchema, UserProfileSchema } from "./schemas/profiles";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  events: EventSchema,
  user_profiles: UserProfileSchema,
  group_profiles: GroupProfileSchema,
  cohorts: CohortSchema,
  cohort_members: CohortMemberSchema,
  annotations: AnnotationSchema,
  annotation_tags: AnnotationTagSchema,
  data_definitions: DataDefinitionSchema,
  data_definition_tags: DataDefinitionTagSchema,
  feature_flags: FeatureFlagSchema,
  experiments: ExperimentSchema,
  lookup_tables: LookupTableSchema,
  warehouse_imports: WarehouseImportSchema,
};
