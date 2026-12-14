import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, readAt } from "./shared";

const snapshotNote = "A row whose `readAt` is older than the newest `readAt` was deleted.";

export const EventCategoryFields = {
  id: field(Long, "Category ID."),
  name: field(Schema.String, "Category name."),
};

export const EventCategorySchema = Schema.Struct({ ...EventCategoryFields, readAt })
  .annotate({ description: `Taxonomy event categories. ${snapshotNote}` })
  .pipe(Iceberg.identifier("id"));

export type EventCategory = Schema.Schema.Type<typeof EventCategorySchema>;

export const EventTypeFields = {
  event_type: field(Schema.String, "Event name."),
  display_name: field(Schema.NullOr(Schema.String), "Name shown in charts."),
  description: field(Schema.NullOr(Schema.String), "Description."),
  category: field(
    Schema.NullOr(Schema.Struct({ name: field(Schema.String, "Category name.") })),
    "Category.",
  ),
  owner: field(Schema.NullOr(Schema.String), "Owner."),
  tags: field(Schema.Array(Schema.String), "Tags."),
  is_active: field(Schema.Boolean, "Whether it counts a user as active."),
  deleted: field(Schema.Boolean, "Deleted in Taxonomy. Its events stay in the export."),
  is_hidden_from_dropdowns: field(Schema.Boolean, "Hidden from chart dropdowns."),
  is_hidden_from_persona_results: field(Schema.Boolean, "Hidden from personas."),
  is_hidden_from_pathfinder: field(Schema.Boolean, "Hidden from Pathfinder."),
  is_hidden_from_timeline: field(Schema.Boolean, "Hidden from user timelines."),
};

export const EventTypeSchema = Schema.Struct({ ...EventTypeFields, readAt })
  .annotate({
    description: `Taxonomy event types, deleted ones too. Hidden ones are left out by Amplitude. ${snapshotNote}`,
  })
  .pipe(Iceberg.identifier("event_type"));

export type EventType = Schema.Schema.Type<typeof EventTypeSchema>;

const propertyFields = {
  description: field(Schema.NullOr(Schema.String), "Description."),
  type: field(Schema.NullOr(Schema.String), "Data type, such as `string` or `any`."),
  regex: field(Schema.NullOr(Schema.String), "Pattern values must match."),
  enum_values: field(Schema.NullOr(Schema.String), "Allowed values, split by commas."),
  is_array_type: field(Schema.Boolean, "Whether values are lists."),
  is_hidden: field(Schema.Boolean, "Hidden from charts."),
  classifications: field(Schema.Array(Schema.String), "Data classifications, such as `PII`."),
};

export const EventPropertyFields = {
  event_type: field(Schema.NullOr(Schema.String), "Event it belongs to. Null for shared ones."),
  event_property: field(Schema.String, "Property name."),
  ...propertyFields,
  is_required: field(Schema.Boolean, "Whether the event must have it."),
};

export const EventPropertySchema = Schema.Struct({
  id: field(
    Schema.String,
    "`{event_type}:{event_property}`, with an empty event type for shared ones.",
  ),
  ...EventPropertyFields,
  readAt,
})
  .annotate({ description: `Taxonomy event properties, per event and shared. ${snapshotNote}` })
  .pipe(Iceberg.identifier("id"));

export type EventProperty = Schema.Schema.Type<typeof EventPropertySchema>;

export const UserPropertyFields = {
  user_property: field(Schema.String, "Property name. Custom ones start with `gp:`."),
  ...propertyFields,
  deleted: field(Schema.Boolean, "Deleted in Taxonomy."),
};

export const UserPropertySchema = Schema.Struct({ ...UserPropertyFields, readAt })
  .annotate({ description: `Taxonomy user properties, deleted ones too. ${snapshotNote}` })
  .pipe(Iceberg.identifier("user_property"));

export type UserProperty = Schema.Schema.Type<typeof UserPropertySchema>;

export const GroupPropertyFields = {
  group_type: field(Schema.NullOr(Schema.String), "Group type. Null for shared ones."),
  group_property: field(Schema.String, "Property name."),
  ...propertyFields,
};

export const GroupPropertySchema = Schema.Struct({
  id: field(
    Schema.String,
    "`{group_type}:{group_property}`, with an empty group type for shared ones.",
  ),
  ...GroupPropertyFields,
  readAt,
})
  .annotate({
    description: `Taxonomy group properties: shared ones, and those of the group types in AMPLITUDE_GROUP_TYPES. ${snapshotNote}`,
  })
  .pipe(Iceberg.identifier("id"));

export type GroupProperty = Schema.Schema.Type<typeof GroupPropertySchema>;
