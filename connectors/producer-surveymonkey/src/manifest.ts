import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const SurveyMonkeyConfigDef = Manifest.defineConfig({
  accessToken: Manifest.secret({
    runtimeKey: "SURVEYMONKEY_ACCESS_TOKEN",
    description:
      "Access token of a private app, from developer.surveymonkey.com > My Apps > your app > Settings.",
  }),
  region: Manifest.select({
    runtimeKey: "SURVEYMONKEY_REGION",
    description: "Where the account lives: `us`, `eu` or `ca`.",
    values: ["us", "eu", "ca"],
    default: "us",
  }),
});

export type SurveyMonkeyConfig = Manifest.ConfigValuesOf<typeof SurveyMonkeyConfigDef>;

const resource = (name: string, capabilities: ReadonlyArray<"backfill" | "changes">) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const polled = ["backfill", "changes"] as const;
const snapshot = ["changes"] as const;

export const manifest = Manifest.define({
  name: "producer-surveymonkey",
  title: "SurveyMonkey",
  config: SurveyMonkeyConfigDef.spec,
  resources: [
    resource("surveys", snapshot),
    resource("survey_pages", snapshot),
    resource("survey_questions", snapshot),
    resource("question_options", snapshot),
    resource("responses", polled),
    resource("response_answers", polled),
    resource("collectors", snapshot),
    resource("collector_messages", snapshot),
    resource("message_recipients", snapshot),
    resource("contacts", snapshot),
    resource("contact_lists", snapshot),
    resource("contact_list_members", snapshot),
    resource("contact_fields", snapshot),
    resource("survey_folders", snapshot),
    resource("webhooks", snapshot),
    resource("users", snapshot),
    resource("groups", snapshot),
    resource("group_members", snapshot),
    resource("workgroups", snapshot),
    resource("workgroup_members", snapshot),
    resource("workgroup_shares", snapshot),
    resource("roles", snapshot),
    resource("survey_categories", snapshot),
    resource("survey_templates", snapshot),
    resource("team_survey_templates", snapshot),
    resource("survey_languages", snapshot),
  ],
});
