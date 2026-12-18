import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect, Schema } from "effect";

import { field, IsoDate, Json, Long, maybe, readAt } from "./shared";

const snapshotNote = "A row whose `readAt` is older than the newest `readAt` was deleted.";

const VariantSchema = Schema.Struct({
  key: field(Schema.String, "Variant key."),
  name: maybe(Schema.String, "Name."),
  description: maybe(Schema.String, "Description."),
  payload: maybe(Json, "Payload sent with the variant, as JSON."),
});

export const FlagFields = {
  id: field(Schema.String, "ID."),
  version: field(Long, "Config version. It goes up with each change."),
  projectId: field(Schema.String, "Project ID."),
  key: field(Schema.String, "Key the SDKs use."),
  name: field(Schema.String, "Name."),
  description: maybe(Schema.String, "Description."),
  enabled: field(Schema.Boolean, "Whether it is on."),
  evaluationMode: field(Schema.String, "`remote` or `local`."),
  bucketingKey: field(Schema.String, "User field that picks the bucket."),
  bucketingUnit: maybe(Schema.String, "Unit users are bucketed by."),
  deployments: field(Schema.Array(Schema.String), "IDs of the deployments that serve it."),
  variants: field(Schema.Array(VariantSchema), "Variants."),
  rolloutPercentage: field(Schema.Finite, "Share of targeted users who get a variant, 0 to 100."),
  rolloutWeights: field(Json, "Weight of each variant, by key, as JSON."),
  targetSegments: field(Json, "Targeting rules, as JSON."),
  parentDependencies: maybe(Json, "Flags this one depends on, as JSON."),
  testers: field(
    Schema.Array(
      Schema.Struct({
        variantKey: field(Schema.String, "Variant key."),
        values: field(Schema.Array(Schema.String), "User or device IDs."),
      }),
    ).pipe(Schema.withDecodingDefaultKey(Effect.succeed([]))),
    "Users and devices added to a variant by hand.",
  ),
  tags: field(Schema.Array(Schema.String), "Tags."),
  owners: field(Json, "Owners, as JSON."),
  deleted: field(Schema.Boolean, "Archived."),
  createdBy: field(Schema.String, "Who made it: a user, or a management key ID."),
  lastModifiedBy: field(Schema.String, "Who last changed it."),
  createdAt: field(IsoDate, "When it was made."),
  lastModifiedAt: field(IsoDate, "When it last changed."),
};

export const FlagSchema = Schema.Struct({ ...FlagFields, readAt })
  .annotate({ description: `Experiment feature flags, archived ones too. ${snapshotNote}` })
  .pipe(Iceberg.identifier("id"));

export type Flag = Schema.Schema.Type<typeof FlagSchema>;

export const ExperimentFields = {
  ...FlagFields,
  deliveryMethod: field(Schema.String, "`feature` or `web`."),
  experimentType: field(Schema.String, "Type, such as `a-b-test`."),
  state: field(Schema.String, "State, such as `planning` or `running`."),
  startDate: maybe(IsoDate, "When it started."),
  endDate: maybe(IsoDate, "When it ended."),
  decision: maybe(Schema.String, "Decision made at the end."),
  decisionReason: maybe(Schema.String, "Why."),
  rolledOutVariant: maybe(Schema.String, "Variant rolled out to everyone."),
  stickyBucketing: field(Schema.Boolean, "Whether users keep their first variant."),
};

export const ExperimentSchema = Schema.Struct({ ...ExperimentFields, readAt })
  .annotate({ description: `Experiments, archived ones too. ${snapshotNote}` })
  .pipe(Iceberg.identifier("id"));

export type Experiment = Schema.Schema.Type<typeof ExperimentSchema>;

// Holdouts and mutex groups need a paid plan, so these come from the docs.
export const HoldoutFields = {
  id: field(Schema.String, "ID."),
  projectId: field(Schema.String, "Project ID."),
  key: field(Schema.String, "Key."),
  name: field(Schema.String, "Name."),
  description: maybe(Schema.String, "Description."),
  holdoutPercentage: field(Schema.Finite, "Share of users held out, 0 to 100."),
  variantName: maybe(Schema.String, "Variant held-out users get."),
  experiments: field(Json, "Experiments it holds users out of, as JSON."),
  deleted: field(Schema.Boolean, "Archived."),
  createdBy: maybe(Schema.String, "Who made it."),
  lastModifiedBy: maybe(Schema.String, "Who last changed it."),
  createdAt: maybe(IsoDate, "When it was made."),
  lastModifiedAt: maybe(IsoDate, "When it last changed."),
};

export const HoldoutSchema = Schema.Struct({ ...HoldoutFields, readAt })
  .annotate({ description: `Holdout groups. ${snapshotNote}` })
  .pipe(Iceberg.identifier("id"));

export type Holdout = Schema.Schema.Type<typeof HoldoutSchema>;

export const MutexGroupFields = {
  id: field(Schema.String, "ID."),
  projectId: field(Schema.String, "Project ID."),
  key: field(Schema.String, "Key."),
  name: field(Schema.String, "Name."),
  description: maybe(Schema.String, "Description."),
  slots: field(Json, "Slots and the experiments in each, as JSON."),
};

export const MutexGroupSchema = Schema.Struct({ ...MutexGroupFields, readAt })
  .annotate({
    description: `Mutual exclusion groups, which keep users in one experiment of a group. ${snapshotNote}`,
  })
  .pipe(Iceberg.identifier("id"));

export type MutexGroup = Schema.Schema.Type<typeof MutexGroupSchema>;

// The deployment `key` is left out: server keys are secret.
export const DeploymentFields = {
  id: field(Schema.String, "ID."),
  projectId: field(Schema.String, "Project ID."),
  label: field(Schema.String, "Name."),
  deleted: field(Schema.Boolean, "Archived."),
};

export const DeploymentSchema = Schema.Struct({ ...DeploymentFields, readAt })
  .annotate({ description: `Experiment deployments, without their keys. ${snapshotNote}` })
  .pipe(Iceberg.identifier("id"));

export type Deployment = Schema.Schema.Type<typeof DeploymentSchema>;

export const VersionResponseSchema = Schema.Struct({
  createdAt: IsoDate,
  createdBy: Schema.String,
  version: Long,
  flagConfig: Schema.StructWithRest(
    Schema.Struct({ id: Schema.String, projectId: Schema.String }),
    [Schema.Record(Schema.String, Schema.Json)],
  ),
});

export const FlagVersionSchema = Schema.Struct({
  id: field(Schema.String, "`{flag_id}:{version}`."),
  flag_id: field(Schema.String, "ID of the flag or experiment."),
  version: field(Long, "Version."),
  createdAt: field(IsoDate, "When this version was saved. It is the row version."),
  createdBy: field(Schema.String, "Who saved it."),
  config: field(Schema.String, "Config of this version, as JSON."),
})
  .annotate({ description: "Every saved config of flags and experiments. Rows never change." })
  .pipe(Iceberg.identifier("id"));

export type FlagVersion = Schema.Schema.Type<typeof FlagVersionSchema>;
