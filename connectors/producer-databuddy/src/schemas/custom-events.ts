import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { eventFields, field, ProfileId, StringMap } from "./shared";

const text = (description: string) => field(Schema.NullOr(Schema.String), description);

export const CustomEventSchema = Schema.Struct({
  ...eventFields,
  event_name: field(Schema.String, "Event name. Flag exposures are `$flag_evaluated`."),
  anonymous_id: text("Anonymous visitor ID. Null for server events without one."),
  session_id: text("Random ID of the visit. Null for server events without one."),
  profile_id: field(ProfileId, "Your user ID from `identify()`. Null when anonymous."),
  property_keys: field(Schema.Array(Schema.String), "Names of the event's properties."),
  flag_key: text("Feature flag key, on flag exposures."),
  flag_variant: text("Variant served, on multivariant flag exposures."),
  flag_value: text("Evaluated flag value as JSON, on flag exposures."),
  groups: field(StringMap, "Group keys from `group()`, by group type, such as company."),
})
  .pipe(Schema.encodeKeys({ id: "row_id" }))
  .annotate({ description: "Databuddy custom events from `track()` and the track API." })
  .pipe(Iceberg.identifier("id"));

export type CustomEvent = Schema.Schema.Type<typeof CustomEventSchema>;
