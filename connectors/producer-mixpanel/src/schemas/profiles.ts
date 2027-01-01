import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Id, Properties, readAt } from "./shared";

/** A page of `/engage`. A page shorter than `page_size` is the last. */
export const EngagePageSchema = Schema.Struct({
  page: Schema.Int,
  page_size: Schema.Int,
  session_id: Schema.String,
  results: Schema.Array(
    Schema.Struct({
      $distinct_id: Id,
      $properties: Schema.Record(Schema.String, Schema.Json),
    }),
  ),
});

export type EngagePage = Schema.Schema.Type<typeof EngagePageSchema>;

const text = (description: string) => field(Schema.NullOr(Schema.String), description);

const profileFields = {
  email: text("`$email`."),
  name: text("`$name`."),
  created: text("`$created`, as the sender set it. Mixpanel doesn't fill it."),
  last_seen: text(
    "`$last_seen` (Updated at): the last profile update, in UTC without a zone. Edits in the UI don't move it.",
  ),
  properties: field(
    Properties,
    "Every profile property by name, the ones above too. Values that aren't text are JSON.",
  ),
  readAt,
};

export const UserProfileSchema = Schema.Struct({
  distinct_id: field(Schema.String, "Canonical user ID."),
  ...profileFields,
})
  .annotate({
    description:
      "Mixpanel user profiles, read once a day. After a read finishes, a profile whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("distinct_id"));

export type UserProfile = Schema.Schema.Type<typeof UserProfileSchema>;

export const GroupProfileSchema = Schema.Struct({
  id: field(Schema.String, "`{data_group_id}:{group ID}`."),
  data_group_id: field(Schema.String, "ID of the group key, such as `company_id`."),
  group_id: field(Schema.String, "The group's ID, such as the company ID."),
  ...profileFields,
})
  .annotate({
    description:
      "Mixpanel group profiles for the group keys in `MIXPANEL_GROUP_IDS`, read once a day. After a read finishes, a profile whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type GroupProfile = Schema.Schema.Type<typeof GroupProfileSchema>;
