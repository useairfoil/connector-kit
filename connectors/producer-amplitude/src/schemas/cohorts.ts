import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, readAt, UnixSeconds } from "./shared";

export const CohortFields = {
  id: field(Schema.String, "Cohort ID, as in its URL."),
  name: field(Schema.String, "Name."),
  description: field(Schema.NullOr(Schema.String), "Description."),
  type: field(Schema.String, "How it was made, such as `manual_upload`."),
  size: field(Schema.NullOr(Long), "Users in it at the last computation."),
  owners: field(Schema.Array(Schema.String), "Owners' emails."),
  viewers: field(Schema.Array(Schema.String), "Emails of people it is shared with."),
  published: field(Schema.Boolean, "Shared with the organization."),
  archived: field(Schema.Boolean, "Archived."),
  hidden: field(Schema.Boolean, "Hidden."),
  finished: field(Schema.Boolean, "Whether its last computation finished."),
  is_predictive: field(Schema.Boolean, "Made by a prediction."),
  is_official_content: field(Schema.Boolean, "Marked official."),
  createdAt: field(UnixSeconds, "When it was made."),
  lastMod: field(UnixSeconds, "When it last changed."),
  lastComputed: field(Schema.NullOr(UnixSeconds), "When its members were last computed."),
  chart_id: field(Schema.NullOr(Schema.String), "Chart it was made from."),
  definition: field(Json, "Its rules, as JSON."),
};

export const CohortSchema = Schema.Struct({ ...CohortFields, readAt })
  .annotate({
    description:
      "Saved behavioral cohorts. A cohort whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type Cohort = Schema.Schema.Type<typeof CohortSchema>;

export const CohortMemberSchema = Schema.Struct({
  id: field(Schema.String, "`{cohort_id}:{amplitude_id}`."),
  cohort_id: field(Schema.String, "Cohort ID."),
  amplitude_id: field(Long, "Amplitude user ID."),
  user_id: field(Schema.NullOr(Schema.String), "User ID set by the app."),
  readAt,
})
  .annotate({
    description:
      "Members of the cohorts in AMPLITUDE_COHORT_IDS, read daily. Needs a paid plan. A member whose `readAt` is older than the newest `readAt` left.",
  })
  .pipe(Iceberg.identifier("id"));

export type CohortMember = Schema.Schema.Type<typeof CohortMemberSchema>;
