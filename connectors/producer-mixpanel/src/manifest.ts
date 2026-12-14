import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const MixpanelConfigDef = Manifest.defineConfig({
  serviceAccountUsername: Manifest.string({
    runtimeKey: "MIXPANEL_SERVICE_ACCOUNT_USERNAME",
    description: "Username of a service account with the Analyst role on the project.",
  }),
  serviceAccountSecret: Manifest.secret({
    runtimeKey: "MIXPANEL_SERVICE_ACCOUNT_SECRET",
    description: "Secret of the service account.",
  }),
  projectId: Manifest.number({
    runtimeKey: "MIXPANEL_PROJECT_ID",
    description: "Project ID, from Project settings.",
    integer: true,
    minimum: 1,
  }),
  workspaceId: Manifest.number({
    runtimeKey: "MIXPANEL_WORKSPACE_ID",
    description:
      "ID of the project's default data view: the number after `/view/` in the project URL.",
    integer: true,
    minimum: 1,
  }),
  region: Manifest.select({
    runtimeKey: "MIXPANEL_REGION",
    description: "Data residency of the project.",
    values: ["us", "eu", "in"],
    default: "us",
  }),
  startDate: Manifest.optional(
    Manifest.date({
      runtimeKey: "MIXPANEL_START_DATE",
      description: "First day of events to backfill. Defaults to Mixpanel's 2 year retention.",
    }),
  ),
  lookbackDays: Manifest.number({
    runtimeKey: "MIXPANEL_LOOKBACK_DAYS",
    description: "Days of events read again once a day, for events that arrive late.",
    integer: true,
    minimum: 1,
    default: 5,
  }),
  groupIds: Manifest.optional(
    Manifest.string({
      runtimeKey: "MIXPANEL_GROUP_IDS",
      placeholder: "-1405123841946871899",
      description:
        "Group key IDs (`data_group_id`) whose group profiles to read, split by commas. They are in Project settings > Group keys.",
    }),
  ),
});

export type MixpanelConfig = Manifest.ConfigValuesOf<typeof MixpanelConfigDef>;

const resource = (name: string, capabilities: ReadonlyArray<"backfill" | "changes">) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const snapshot = ["changes"] as const;

export const manifest = Manifest.define({
  name: "producer-mixpanel",
  title: "Mixpanel",
  config: MixpanelConfigDef.spec,
  resources: [
    resource("events", ["backfill", "changes"]),
    resource("user_profiles", snapshot),
    resource("group_profiles", snapshot),
    resource("cohorts", snapshot),
    resource("cohort_members", snapshot),
    resource("annotations", snapshot),
    resource("annotation_tags", snapshot),
    resource("data_definitions", snapshot),
    resource("data_definition_tags", snapshot),
    resource("feature_flags", snapshot),
    resource("experiments", snapshot),
    resource("lookup_tables", snapshot),
    resource("warehouse_imports", snapshot),
  ],
});
