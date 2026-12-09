import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, readAt, Time } from "./shared";

export const UserFields = {
  id: field(Schema.String, "User ID."),
  username: field(Optional(Schema.String), "Username."),
  first_name: field(Optional(Schema.String), "First name."),
  last_name: field(Optional(Schema.String), "Last name."),
  email: field(Optional(Schema.String), "Email."),
  email_verified: field(Optional(Schema.Boolean), "Whether the email is verified."),
  language: field(Optional(Schema.String), "Language code."),
  account_type: field(Optional(Schema.String), "Plan, such as `basic` or `enterprise_platinum`."),
  date_created: field(Optional(Time), "Time the account was made."),
  date_last_login: field(Optional(Time), "Time of the last sign-in."),
  sso_connections: field(
    Optional(Schema.Array(Schema.String)),
    "Sign-in providers, such as `google`.",
  ),
  features: field(Optional(Json), "Plan features and limits."),
  question_types: field(Optional(Json), "Question types the plan allows."),
};

export const UserSchema = Schema.Struct({ ...UserFields, readAt })
  .annotate({ description: "The user the token belongs to." })
  .pipe(Iceberg.identifier("id"));

export const GroupFields = {
  id: field(Schema.String, "Team ID."),
  name: field(Schema.String, "Name."),
  member_count: field(Optional(Schema.Int), "Members."),
  max_invites: field(Optional(Schema.Int), "Seats."),
  date_created: field(Optional(Time), "Time it was made."),
};

export const GroupSchema = Schema.Struct({ ...GroupFields, readAt })
  .annotate({ description: "Teams (called groups in the API). Team plans only." })
  .pipe(Iceberg.identifier("id"));

export const GroupMemberFields = {
  id: field(Schema.String, "Member ID."),
  user_id: field(Optional(Schema.String), "User ID."),
  username: field(Optional(Schema.String), "Username."),
  first_name: field(Optional(Schema.String), "First name."),
  last_name: field(Optional(Schema.String), "Last name."),
  email: field(Optional(Schema.String), "Email."),
  type: field(Optional(Schema.String), "Role: `regular`, `admin` or `account_owner`."),
  status: field(Optional(Schema.String), "Status: `active` or `pending`."),
  language: field(Optional(Schema.String), "Language code."),
};

export const GroupMemberSchema = Schema.Struct({
  key: field(Schema.String, "Team ID and member ID."),
  group_id: field(Schema.String, "Team in `groups`."),
  ...GroupMemberFields,
  readAt,
})
  .annotate({ description: "Team members. Team plans only." })
  .pipe(Iceberg.identifier("key"));

export const WorkgroupFields = {
  id: field(Schema.String, "Workgroup ID."),
  name: field(Optional(Schema.String), "Name."),
  description: field(Optional(Schema.String), "Description."),
  organization_id: field(Optional(Schema.String), "Organization ID."),
  is_visible: field(Optional(Schema.Boolean), "Whether team members can see it."),
  members_count: field(Optional(Schema.Int), "Members."),
  default_role: field(Optional(Json), "Role new members get."),
  metadata: field(Optional(Json), "Extra data."),
  created_at: field(Optional(Time), "Time it was made."),
  updated_at: field(Optional(Time), "Time it was last changed."),
};

export const WorkgroupSchema = Schema.Struct({ ...WorkgroupFields, readAt })
  .annotate({ description: "Workgroups that share surveys inside a team. Enterprise only." })
  .pipe(Iceberg.identifier("id"));

export const WorkgroupMemberFields = {
  id: field(Schema.String, "User ID of the member."),
  is_workgroup_owner: field(Optional(Schema.Boolean), "Whether they own the workgroup."),
  role_assignment_id: field(Optional(Schema.String), "Role assignment ID."),
  status: field(Optional(Schema.String), "Status: `active` or `pending`."),
  created_at: field(Optional(Time), "Time they were added."),
  updated_at: field(Optional(Time), "Time it was last changed."),
};

export const WorkgroupMemberSchema = Schema.Struct({
  key: field(Schema.String, "Workgroup ID and user ID."),
  workgroup_id: field(Schema.String, "Workgroup in `workgroups`."),
  ...WorkgroupMemberFields,
  readAt,
})
  .annotate({ description: "Workgroup members. Enterprise only." })
  .pipe(Iceberg.identifier("key"));

export const WorkgroupShareFields = {
  id: field(Schema.String, "Share ID."),
  workgroup_id: field(Schema.String, "Workgroup in `workgroups`."),
  organization_id: field(Optional(Schema.String), "Organization ID."),
  owner_user_id: field(Optional(Schema.String), "User ID of the owner."),
  resource_type: field(Optional(Schema.String), "What is shared, such as `survey`."),
  resource_id: field(Optional(Schema.String), "ID of what is shared, such as a survey ID."),
  created_at: field(Optional(Time), "Time it was shared."),
};

export const WorkgroupShareSchema = Schema.Struct({ ...WorkgroupShareFields, readAt })
  .annotate({ description: "Surveys and other things shared with a workgroup. Enterprise only." })
  .pipe(Iceberg.identifier("id"));

export const RoleFields = {
  id: field(Schema.String, "Role ID."),
  name: field(Optional(Schema.String), "Name."),
  description: field(Optional(Schema.String), "Description."),
  is_enabled: field(Optional(Schema.Boolean), "Whether it can be given to members."),
  is_system_role: field(Optional(Schema.Boolean), "Whether SurveyMonkey made it."),
  privileges: field(
    Optional(Schema.Array(Schema.String)),
    "Privileges, such as `design.full_access`.",
  ),
  created_at: field(Optional(Time), "Time it was made."),
  updated_at: field(Optional(Time), "Time it was last changed."),
};

export const RoleSchema = Schema.Struct({ ...RoleFields, readAt })
  .annotate({ description: "Roles members can have in a team. Enterprise only." })
  .pipe(Iceberg.identifier("id"));

export const WebhookFields = {
  id: field(Schema.String, "Webhook ID."),
  name: field(Optional(Schema.String), "Name."),
  event_type: field(Optional(Schema.String), "Event it sends, such as `response_completed`."),
  object_type: field(Optional(Schema.String), "What it watches: `survey`, `collector` or `app`."),
  object_ids: field(Optional(Schema.Array(Schema.String)), "IDs of what it watches."),
  subscription_url: field(
    Optional(Schema.String),
    "Callback URL, without its query, in case that holds a secret.",
  ),
};

export const WebhookSchema = Schema.Struct({ ...WebhookFields, readAt })
  .annotate({ description: "Webhooks made through the API." })
  .pipe(Iceberg.identifier("id"));
