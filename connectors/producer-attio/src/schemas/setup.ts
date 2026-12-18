import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { actor, createdAt, field, id, Json, readAt } from "./shared";

const target = field(Schema.String, "What the parent is: `objects`, `lists` or `activities`.");
const parentId = id("ID of the object, list or activity it belongs to.");

export const WorkspaceMemberFields = {
  first_name: field(Schema.String, "First name."),
  last_name: field(Schema.String, "Last name."),
  avatar_url: field(Schema.NullOr(Schema.String), "URL of the profile picture."),
  email_address: field(Schema.String, "Email address."),
  access_level: field(Schema.String, "Access level: `admin`, `member` or `suspended`."),
  created_at: createdAt("member"),
};

export const WorkspaceMemberSchema = Schema.Struct({
  id: id("Attio workspace member ID."),
  ...WorkspaceMemberFields,
  readAt,
})
  .annotate({ description: "People who can sign in to the Attio workspace." })
  .pipe(Iceberg.identifier("id"));

export const ObjectFields = {
  api_slug: field(Schema.NullOr(Schema.String), "Slug used in the API, such as `people`."),
  singular_noun: field(Schema.NullOr(Schema.String), "Name of one record, such as `Person`."),
  plural_noun: field(Schema.NullOr(Schema.String), "Name of many records, such as `People`."),
  created_at: createdAt("object"),
};

export const ObjectSchema = Schema.Struct({
  id: id("Attio object ID."),
  ...ObjectFields,
  readAt,
})
  .annotate({ description: "Attio objects: people, companies, deals and custom objects." })
  .pipe(Iceberg.identifier("id"));

export const ListFields = {
  api_slug: field(Schema.String, "Slug used in the API."),
  name: field(Schema.String, "Name of the list."),
  parent_object: field(
    Schema.Array(Schema.String),
    "Slugs of the objects whose records can be added.",
  ),
  workspace_access: field(
    Schema.NullOr(Schema.String),
    "Access of the whole workspace: `full-access`, `read-and-write` or `read-only`.",
  ),
  workspace_member_access: field(
    Schema.Array(
      Schema.Struct({
        workspace_member_id: id("Workspace member ID."),
        level: field(Schema.String, "Access level of the member."),
      }),
    ),
    "Access given to single members.",
  ),
  created_by_actor: actor("Who created the list."),
  created_at: createdAt("list"),
};

export const ListSchema = Schema.Struct({
  id: id("Attio list ID."),
  ...ListFields,
  readAt,
})
  .annotate({ description: "Attio lists, such as sales pipelines." })
  .pipe(Iceberg.identifier("id"));

export const AttributeFields = {
  title: field(Schema.String, "Name shown in Attio."),
  description: field(Schema.NullOr(Schema.String), "Description of the attribute."),
  api_slug: field(Schema.String, "Slug used in the API. Keys of `values` use it."),
  type: field(Schema.String, "Attribute type, such as `text`, `select` or `record-reference`."),
  is_system_attribute: field(Schema.Boolean, "Whether Attio made it."),
  is_writable: field(Schema.Boolean, "Whether it can be written."),
  is_required: field(Schema.Boolean, "Whether every record needs a value."),
  is_unique: field(Schema.Boolean, "Whether values are unique."),
  is_multiselect: field(Schema.Boolean, "Whether it holds many values."),
  is_default_value_enabled: field(Schema.Boolean, "Whether new records get a default."),
  is_archived: field(Schema.Boolean, "Whether it is archived."),
  default_value: field(Schema.NullOr(Json), "JSON of the default value."),
  relationship: field(
    Schema.NullOr(
      Schema.Struct({
        id: Schema.Struct({
          object_id: id("Object of the other side."),
          attribute_id: id("Attribute of the other side."),
        }),
        object_slug: field(Schema.String, "Slug of the other object."),
        title: field(Schema.String, "Name of the other attribute."),
        api_slug: field(Schema.String, "Slug of the other attribute."),
        is_multiselect: field(Schema.Boolean, "Whether the other side holds many values."),
      }),
    ),
    "The attribute on the other side of a two-way relationship.",
  ),
  config: field(Json, "JSON of the type settings, such as currency or allowed objects."),
  created_at: createdAt("attribute"),
};

export const AttributeSchema = Schema.Struct({
  id: id("Attio attribute ID."),
  target,
  parent_id: parentId,
  ...AttributeFields,
  readAt,
})
  .annotate({ description: "Attributes of objects, lists and activities, archived ones too." })
  .pipe(Iceberg.identifier("id"));

export const SelectOptionFields = {
  title: field(Schema.String, "Name of the option."),
  is_archived: field(Schema.Boolean, "Whether it is archived."),
};

export const SelectOptionSchema = Schema.Struct({
  id: id("Attio select option ID."),
  attribute_id: id("Select attribute it belongs to."),
  target,
  parent_id: parentId,
  ...SelectOptionFields,
  readAt,
})
  .annotate({ description: "Options of select attributes, archived ones too." })
  .pipe(Iceberg.identifier("id"));

export const StatusFields = {
  title: field(Schema.String, "Name of the status."),
  is_archived: field(Schema.Boolean, "Whether it is archived."),
  celebration_enabled: field(Schema.Boolean, "Whether Attio celebrates reaching it."),
  target_time_in_status: field(
    Schema.NullOr(Schema.String),
    "Target time in this status, as an ISO 8601 duration.",
  ),
};

export const StatusSchema = Schema.Struct({
  id: id("Attio status ID."),
  attribute_id: id("Status attribute it belongs to."),
  target,
  parent_id: parentId,
  ...StatusFields,
  readAt,
})
  .annotate({
    description: "Statuses of status attributes, such as deal stages, archived ones too.",
  })
  .pipe(Iceberg.identifier("id"));

export const ViewFields = {
  title: field(Schema.String, "Name of the view."),
  created_at: createdAt("view"),
};

export const ViewSchema = Schema.Struct({
  id: id("Attio view ID."),
  target,
  parent_id: parentId,
  ...ViewFields,
  readAt,
})
  .annotate({ description: "Saved views of objects and lists, archived ones too." })
  .pipe(Iceberg.identifier("id"));

export const ActivityFields = {
  api_slug: field(Schema.String, "Slug used in the API."),
  singular_noun: field(Schema.String, "Name of one activity record."),
  plural_noun: field(Schema.String, "Name of many activity records."),
  extends: field(
    Schema.Array(
      Schema.Struct({
        schema_id: id("ID of the extended schema."),
        schema_slug: field(Schema.String, "Slug of the extended schema."),
      }),
    ),
    "Schemas this activity builds on.",
  ),
  is_system_activity: field(Schema.Boolean, "Whether Attio made it."),
  created_at: createdAt("activity"),
};

export const ActivitySchema = Schema.Struct({
  id: id("Attio activity ID."),
  ...ActivityFields,
  readAt,
})
  .annotate({ description: "Activity types, such as phone calls or site visits." })
  .pipe(Iceberg.identifier("id"));

export const WebhookFields = {
  target_url: field(Schema.String, "URL Attio sends events to."),
  status: field(Schema.String, "Status: `active`, `degraded` or `inactive`."),
  subscriptions: field(
    Schema.Array(
      Schema.Struct({
        event_type: field(Schema.String, "Event type, such as `record.created`."),
        filter: field(Schema.NullOr(Json), "JSON of the event filter."),
      }),
    ),
    "Events the webhook gets.",
  ),
  created_at: createdAt("webhook"),
};

export const WebhookSchema = Schema.Struct({
  id: id("Attio webhook ID."),
  ...WebhookFields,
  readAt,
})
  .annotate({ description: "Webhooks set up in the workspace. The secret is never read." })
  .pipe(Iceberg.identifier("id"));
