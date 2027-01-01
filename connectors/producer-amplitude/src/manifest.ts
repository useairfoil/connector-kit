import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const AmplitudeConfigDef = Manifest.defineConfig({
  apiKey: Manifest.string({
    runtimeKey: "AMPLITUDE_API_KEY",
    description: "API key of the project, from Settings > Projects > General.",
  }),
  secretKey: Manifest.secret({
    runtimeKey: "AMPLITUDE_SECRET_KEY",
    description: "Secret key of the project. Amplitude shows it only once.",
  }),
  projectId: Manifest.number({
    runtimeKey: "AMPLITUDE_PROJECT_ID",
    description: "Project ID, from Settings > Projects > General.",
    integer: true,
    minimum: 1,
  }),
  region: Manifest.select({
    runtimeKey: "AMPLITUDE_REGION",
    description: "Data residency of the project. Keys don't work across regions.",
    values: ["us", "eu"],
    default: "us",
  }),
  experimentManagementKey: Manifest.optional(
    Manifest.secret({
      runtimeKey: "AMPLITUDE_EXPERIMENT_MANAGEMENT_KEY",
      description:
        "Experiment management API key, from Experiment > Management API. Only the Experiment tables need it.",
    }),
  ),
  startDate: Manifest.optional(
    Manifest.date({
      runtimeKey: "AMPLITUDE_START_DATE",
      description: "First day of events and reports to backfill. Defaults to 1 year back.",
    }),
  ),
  cohortIds: Manifest.optional(
    Manifest.string({
      runtimeKey: "AMPLITUDE_COHORT_IDS",
      placeholder: "0blfw3fj,8xk2m1qa",
      description:
        "Cohorts whose members to read each day, split by commas. Needs a paid plan. Each read uses 1 of the 500 cohort downloads a month.",
    }),
  ),
  groupTypes: Manifest.optional(
    Manifest.string({
      runtimeKey: "AMPLITUDE_GROUP_TYPES",
      placeholder: "company,team",
      description:
        "Group types whose group properties to read, split by commas. The API can't list them.",
    }),
  ),
});

export type AmplitudeConfig = Manifest.ConfigValuesOf<typeof AmplitudeConfigDef>;

const resource = (name: string, capabilities: ReadonlyArray<"backfill" | "changes">) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

// Report tables read their history on the first changes pass.
const backfilled = new Set(["events", "flag_versions"]);

export const manifest = Manifest.define({
  name: "producer-amplitude",
  title: "Amplitude",
  config: AmplitudeConfigDef.spec,
  resources: Object.keys(tableSchemas).map((name) =>
    resource(name, backfilled.has(name) ? ["backfill", "changes"] : ["changes"]),
  ),
});
