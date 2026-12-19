import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, readAt } from "./shared";

export const CohortFields = {
  id: field(Long, "Cohort ID."),
  name: field(Schema.String, "Name."),
  description: field(Schema.String, "Description. Empty when none."),
  count: field(Long, "Users in the cohort when Mixpanel last counted."),
  is_visible: field(Schema.Int, "1 when the cohort shows in the UI, 0 when hidden."),
  created: field(Schema.String, "When it was made, as `YYYY-MM-DD HH:mm:ss` in project time."),
};

export const CohortSchema = Schema.Struct({ ...CohortFields, readAt })
  .annotate({
    description:
      "Saved cohorts. A cohort whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type Cohort = Schema.Schema.Type<typeof CohortSchema>;

export const CohortMemberSchema = Schema.Struct({
  id: field(Schema.String, "`{cohort_id}:{distinct_id}`."),
  cohort_id: field(Long, "Cohort ID."),
  distinct_id: field(Schema.String, "Canonical user ID. Some members have no profile."),
  readAt,
})
  .annotate({
    description:
      "Users in each saved cohort, read once a day. After a read finishes, a member whose `readAt` is older than the newest `readAt` left it.",
  })
  .pipe(Iceberg.identifier("id"));

export type CohortMember = Schema.Schema.Type<typeof CohortMemberSchema>;
