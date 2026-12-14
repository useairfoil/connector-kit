import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { AnnotationSchema, AnnotationTagSchema } from "../schemas/annotations";
import { CohortMemberSchema, CohortSchema } from "../schemas/cohorts";
import { EventSchema } from "../schemas/events";
import { ExperimentSchema, FeatureFlagSchema } from "../schemas/experiments";
import { LookupTableSchema, WarehouseImportSchema } from "../schemas/imports";
import { DataDefinitionSchema, DataDefinitionTagSchema } from "../schemas/lexicon";
import { GroupProfileSchema, UserProfileSchema } from "../schemas/profiles";
import { accountRows } from "./account";
import { setupRows } from "./setup";

export const demo = Demo.define({
  name: "producer-mixpanel",
  setup: {
    tables: [
      Demo.table({ name: "cohorts", rowSchema: CohortSchema, version: "readAt" }),
      Demo.table({ name: "annotations", rowSchema: AnnotationSchema, version: "readAt" }),
      Demo.table({ name: "annotation_tags", rowSchema: AnnotationTagSchema, version: "readAt" }),
      Demo.table({ name: "data_definitions", rowSchema: DataDefinitionSchema, version: "readAt" }),
      Demo.table({
        name: "data_definition_tags",
        rowSchema: DataDefinitionTagSchema,
        version: "readAt",
      }),
      Demo.table({ name: "feature_flags", rowSchema: FeatureFlagSchema, version: "readAt" }),
      Demo.table({ name: "experiments", rowSchema: ExperimentSchema, version: "readAt" }),
      Demo.table({ name: "lookup_tables", rowSchema: LookupTableSchema, version: "readAt" }),
      Demo.table({
        name: "warehouse_imports",
        rowSchema: WarehouseImportSchema,
        version: "readAt",
      }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({ name: "events", rowSchema: EventSchema, version: "processed_at" }),
      Demo.table({ name: "user_profiles", rowSchema: UserProfileSchema, version: "readAt" }),
      Demo.table({ name: "group_profiles", rowSchema: GroupProfileSchema, version: "readAt" }),
      Demo.table({ name: "cohort_members", rowSchema: CohortMemberSchema, version: "readAt" }),
    ],
    rows: accountRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
