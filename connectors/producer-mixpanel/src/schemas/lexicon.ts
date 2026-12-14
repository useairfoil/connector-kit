import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, readAt } from "./shared";

const Time = Schema.NullOr(Schema.DateFromString);

/** Fields every definition type has. The others leave out what they lack. */
export const DataDefinitionFields = {
  id: field(Schema.String, "Definition ID. Stays the same after a rename."),
  type: field(
    Schema.String,
    "`event`, `event_property`, `user_property`, `custom_event`, `custom_property`, `behavior`, `metric` or `cohort`.",
  ),
  name: field(Schema.String, "Name, as tracked."),
  display_name: field(Schema.optional(Schema.NullOr(Schema.String)), "Name shown in the UI."),
  description: field(Schema.NullOr(Schema.String), "Description."),
  event_name: field(
    Schema.optional(Schema.String),
    "For an `event_property`, the event it belongs to.",
  ),
  tags: field(Schema.Array(Schema.String), "Tag names."),
  owners: field(
    Schema.Array(
      Schema.Struct({
        type: field(Schema.String, "`user` or `team`."),
        id: field(Schema.String, "User or team ID."),
        display_name: field(Schema.NullOr(Schema.String), "Name."),
        resolved: field(Schema.Boolean, "Whether the owner still exists."),
      }),
    ),
    "Owners.",
  ),
  hidden: field(Schema.optional(Schema.Boolean), "Hidden in the UI."),
  blocked: field(Schema.optional(Schema.Boolean), "Its incoming data is dropped at ingest."),
  verified: field(Schema.optional(Schema.Boolean), "Verified."),
  last_verified_at: field(Schema.optional(Time), "When it was last verified."),
  last_verified_by: field(
    Schema.optional(
      Schema.NullOr(
        Schema.Struct({
          type: field(Schema.String, "`user` or `service_account`."),
          id: field(Schema.String, "User ID."),
          display_name: field(Schema.String, "Name, or email when no name is set."),
        }),
      ),
    ),
    "Who last verified it.",
  ),
  merged_into: field(
    Schema.optional(
      Schema.NullOr(
        Schema.Struct({
          id: field(Schema.String, "Definition ID."),
          name: field(Schema.String, "Name."),
        }),
      ),
    ),
    "The definition this one is merged into.",
  ),
  definition: field(
    Schema.optional(Json),
    "JSON of how a custom event, custom property, behavior, metric or cohort is built.",
  ),
  created_at: field(Time, "When the definition was stored. Null when it never was."),
  updated_at: field(Time, "When the definition was last changed. Null when it was never stored."),
  first_tracked_at: field(Schema.optional(Time), "When data for the event was first seen."),
};

export const DataDefinitionSchema = Schema.Struct({ ...DataDefinitionFields, readAt })
  .annotate({
    description:
      "Lexicon: events, properties and saved definitions with their descriptions. A definition whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type DataDefinition = Schema.Schema.Type<typeof DataDefinitionSchema>;

export const DataDefinitionTagFields = {
  id: field(Schema.String, "Tag ID."),
  name: field(Schema.String, "Name."),
  entity_count: field(Long, "Definitions with the tag."),
};

export const DataDefinitionTagSchema = Schema.Struct({ ...DataDefinitionTagFields, readAt })
  .annotate({
    description:
      "Lexicon tags. A tag whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type DataDefinitionTag = Schema.Schema.Type<typeof DataDefinitionTagSchema>;
