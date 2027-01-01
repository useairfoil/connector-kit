import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Id, Json, Long, readAt } from "./shared";

// Optional fields follow Mixpanel's specs. Experiments mark almost every
// field optional, so only the key ones are required here.
const text = (description: string) =>
  field(Schema.optional(Schema.NullOr(Schema.String)), description);
const time = (description: string) =>
  field(Schema.optional(Schema.NullOr(Schema.DateFromString)), description);

const contentFields = {
  name: field(Schema.String, "Name."),
  tags: field(Schema.optional(Schema.Array(Schema.String)), "Tags."),
  created: field(Schema.DateFromString, "When it was made."),
  creator_id: field(Schema.optional(Schema.NullOr(Long)), "User ID of who made it."),
  creator_name: text("Name of who made it."),
  creator_email: text("Email of who made it."),
  modified: field(Schema.DateFromString, "When it was last changed."),
  last_modified_by_id: field(
    Schema.optional(Schema.NullOr(Long)),
    "User ID of who last changed it.",
  ),
  last_modified_by_name: text("Name of who last changed it."),
  last_modified_by_email: text("Email of who last changed it."),
  deleted: time("When it was archived. Null when it isn't."),
};

export const FeatureFlagFields = {
  id: field(Schema.String, "Flag ID (UUID)."),
  key: field(Schema.String, "Key the SDKs ask for."),
  ...contentFields,
  status: text("`enabled`, `disabled` or `archived`."),
  context: field(Schema.String, "Property the flag assigns by, such as `distinct_id`."),
  data_group_id: field(
    Schema.optional(Schema.NullOr(Id)),
    "Group key ID when the flag assigns groups.",
  ),
  experiment_id: text("ID of the experiment that uses the flag."),
  is_experiment_active: field(
    Schema.optional(Schema.NullOr(Schema.Boolean)),
    "Whether that experiment runs.",
  ),
  serving_method: field(Schema.String, "How the flag is served, such as `client` or `server`."),
  ruleset: field(Json, "JSON of the variants, rollout and targeting rules."),
  enabled_at: time("When it was last turned on."),
};

export const FeatureFlagSchema = Schema.Struct({ ...FeatureFlagFields, readAt })
  .annotate({
    description:
      "Feature flags, archived ones too. A flag whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type FeatureFlag = Schema.Schema.Type<typeof FeatureFlagSchema>;

export const ExperimentFields = {
  id: field(Schema.String, "Experiment ID."),
  ...contentFields,
  description: text("Description."),
  hypothesis: text("Hypothesis."),
  status: text("Status, such as `draft`, `active` or `concluded`."),
  variants: field(Schema.optional(Json), "JSON of the variants and their split."),
  metrics: field(Schema.optional(Json), "JSON of the metrics it measures."),
  settings: field(Schema.optional(Json), "JSON of the settings."),
  results_cache: field(Schema.optional(Json), "JSON of the last results Mixpanel computed."),
  start_date: text("Start date."),
  end_date: text("End date."),
  feature_flag: field(Schema.optional(Schema.NullOr(Json)), "JSON of the flag it uses."),
};

export const ExperimentSchema = Schema.Struct({ ...ExperimentFields, readAt })
  .annotate({
    description:
      "Experiments. An experiment whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type Experiment = Schema.Schema.Type<typeof ExperimentSchema>;
