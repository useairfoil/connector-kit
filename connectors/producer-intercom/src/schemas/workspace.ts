import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Id, Json, Optional, readAt, Time } from "./shared";

const IdList = Schema.Array(Id);

export const AdminFields = {
  id: field(Schema.String, "Admin ID."),
  type: field(Optional(Schema.String), "`admin` or `team`."),
  name: field(Optional(Schema.String), "Name."),
  email: field(Optional(Schema.String), "Email."),
  job_title: field(Optional(Schema.String), "Job title."),
  away_mode_enabled: field(Optional(Schema.Boolean), "Whether away mode is on."),
  away_mode_reassign: field(
    Optional(Schema.Boolean),
    "Whether new replies go to others when away.",
  ),
  away_status_reason_id: field(Optional(Id), "Reason in `away_status_reasons`."),
  has_inbox_seat: field(Optional(Schema.Boolean), "Whether it has an inbox seat."),
  team_ids: field(Optional(IdList), "Teams in `teams`."),
  avatar: field(Optional(Schema.Struct({ image_url: Optional(Schema.String) })), "Avatar image."),
  team_priority_level: field(Optional(Json), "Primary and secondary teams, as JSON."),
  role: field(
    Optional(Schema.Struct({ id: Id, name: Optional(Schema.String) })),
    "Role, from `roles`.",
  ),
};
export const AdminSchema = Schema.Struct({ ...AdminFields, readAt })
  .annotate({ description: "Teammates (admins) in the workspace." })
  .pipe(Iceberg.identifier("id"));

export const TeamFields = {
  id: field(Schema.String, "Team ID."),
  name: field(Schema.String, "Name."),
  admin_ids: field(Optional(IdList), "Admins in `admins` on the team."),
  admin_priority_level: field(Optional(Json), "Primary and secondary admins, as JSON."),
  assignment_limit: field(Optional(Schema.Int), "Most open conversations per teammate."),
  distribution_method: field(Optional(Schema.String), "How conversations are shared out."),
};
export const TeamSchema = Schema.Struct({ ...TeamFields, readAt })
  .annotate({ description: "Teams of admins." })
  .pipe(Iceberg.identifier("id"));

export const TeamMetricFields = {
  admin_id: field(Schema.String, "Admin in `admins`."),
  open: field(Optional(Schema.Int), "Open conversations."),
  idle: field(Optional(Schema.Int), "Open conversations with no reply for 30 minutes."),
  snoozed: field(Optional(Schema.Int), "Snoozed conversations."),
};
export const TeamMetricSchema = Schema.Struct({
  id: field(Schema.String, "Team ID and admin ID."),
  team_id: field(Schema.String, "Team in `teams`."),
  ...TeamMetricFields,
  readAt,
})
  .annotate({
    description:
      "Conversation counts per teammate and team, as of `readAt`. A current count, not history.",
  })
  .pipe(Iceberg.identifier("id"));

export const RoleFields = {
  id: field(Schema.String, "Role ID."),
  name: field(Schema.String, "Name."),
  description: field(Optional(Schema.String), "Description."),
};
export const RoleSchema = Schema.Struct({ ...RoleFields, readAt })
  .annotate({ description: "Teammate roles and their names." })
  .pipe(Iceberg.identifier("id"));

export const AwayStatusReasonFields = {
  id: field(Schema.String, "Reason ID."),
  label: field(Schema.String, "Label."),
  emoji: field(Optional(Schema.String), "Emoji."),
  order: field(Optional(Schema.Int), "Position in the list."),
  deleted: field(Optional(Schema.Boolean), "Whether it was removed from the list."),
  associated_to_phone_status: field(Optional(Schema.String), "Phone status it goes with."),
};
export const AwayStatusReasonSchema = Schema.Struct({ ...AwayStatusReasonFields, readAt })
  .annotate({ description: "Reasons teammates pick when they set themselves away." })
  .pipe(Iceberg.identifier("id"));

const TimeIntervals = field(
  Optional(Json),
  "Open hours as `day_of_week`, `start_minute` and `end_minute`, as JSON.",
);

export const OfficeHoursScheduleFields = {
  id: field(Schema.String, "Schedule ID."),
  name: field(Schema.String, "Name."),
  time_zone_name: field(Optional(Schema.String), "Time zone."),
  time_intervals: TimeIntervals,
  twenty_four_seven: field(Optional(Schema.Boolean), "Whether it is always open."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const OfficeHoursScheduleSchema = Schema.Struct({ ...OfficeHoursScheduleFields, readAt })
  .annotate({ description: "Office hours schedules." })
  .pipe(Iceberg.identifier("id"));

export const OfficeHoursExceptionFields = {
  id: field(Schema.String, "Exception ID."),
  office_hours_schedule_id: field(Schema.String, "Schedule in `office_hours_schedules`."),
  exception_date: field(Schema.String, "Date, as `YYYY-MM-DD`."),
  exception_type: field(Schema.String, "`closed` or `custom_hours`."),
  name: field(Optional(Schema.String), "Name, such as a holiday."),
  time_intervals: TimeIntervals,
  recurring_annually: field(Optional(Schema.Boolean), "Whether it repeats every year."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const OfficeHoursExceptionSchema = Schema.Struct({ ...OfficeHoursExceptionFields, readAt })
  .annotate({ description: "Days when office hours differ, such as holidays." })
  .pipe(Iceberg.identifier("id"));

export const TagFields = {
  id: field(Schema.String, "Tag ID."),
  name: field(Schema.String, "Name."),
};
export const TagSchema = Schema.Struct({ ...TagFields, readAt })
  .annotate({ description: "Tags for contacts, companies and conversations." })
  .pipe(Iceberg.identifier("id"));

export const SegmentFields = {
  id: field(Schema.String, "Segment ID."),
  name: field(Schema.String, "Name."),
  person_type: field(Optional(Schema.String), "`user` or `contact` (leads)."),
  count: field(Optional(Schema.Int), "Contacts in it."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const SegmentSchema = Schema.Struct({ ...SegmentFields, readAt })
  .annotate({ description: "Saved segments of contacts." })
  .pipe(Iceberg.identifier("id"));

export const DataAttributeFields = {
  id: field(Optional(Id), "Attribute ID. Built-in attributes may have none."),
  model: field(Schema.String, "`contact` or `company`."),
  name: field(Schema.String, "Name, as used in `custom_attributes`."),
  full_name: field(Optional(Schema.String), "Full name, such as `custom_attributes.plan`."),
  label: field(Optional(Schema.String), "Label shown in Intercom."),
  description: field(Optional(Schema.String), "Description."),
  data_type: field(Optional(Schema.String), "Type, such as `string`, `integer` or `date`."),
  options: field(Optional(Schema.Array(Schema.String)), "Allowed values of a list."),
  api_writable: field(Optional(Schema.Boolean), "Whether the API can set it."),
  messenger_writable: field(Optional(Schema.Boolean), "Whether the Messenger can set it."),
  ui_writable: field(Optional(Schema.Boolean), "Whether teammates can set it."),
  custom: field(Optional(Schema.Boolean), "Whether it is a custom attribute."),
  archived: field(Optional(Schema.Boolean), "Whether it is archived."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
  admin_id: field(Optional(Schema.String), "Admin in `admins` who made it."),
};
export const DataAttributeSchema = Schema.Struct({
  key: field(Schema.String, "`model` and `name`."),
  ...DataAttributeFields,
  readAt,
})
  .annotate({ description: "Contact and company attributes, built-in and custom." })
  .pipe(Iceberg.identifier("key"));

export const ConversationAttributeFields = {
  id: field(Id, "Attribute ID."),
  name: field(Schema.String, "Name, as used in `custom_attributes`."),
  description: field(Optional(Schema.String), "Description."),
  data_type: field(Optional(Schema.String), "Type, such as `string`, `list` or `datetime`."),
  required: field(Optional(Schema.Boolean), "Whether teammates must fill it in."),
  visible_to_team_ids: field(Optional(IdList), "Teams in `teams` that see it."),
  options: field(Optional(Json), "Choices of a list attribute, as JSON."),
  archived: field(Optional(Schema.Boolean), "Whether it is archived."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
  admin_id: field(Optional(Schema.String), "Admin in `admins` who made it."),
};
export const ConversationAttributeSchema = Schema.Struct({ ...ConversationAttributeFields, readAt })
  .annotate({ description: "Conversation attributes, including archived ones." })
  .pipe(Iceberg.identifier("id"));

export const SubscriptionTypeFields = {
  id: field(Schema.String, "Subscription type ID."),
  state: field(Optional(Schema.String), "`live`, `draft` or `archived`."),
  consent_type: field(Optional(Schema.String), "`opt_in` or `opt_out`."),
  content_types: field(Optional(Schema.Array(Schema.String)), "`email` and `sms_message`."),
  default_translation: field(
    Optional(
      Schema.Struct({
        name: Optional(Schema.String),
        description: Optional(Schema.String),
        locale: Optional(Schema.String),
      }),
    ),
    "Name and description in the default language.",
  ),
  translations: field(Optional(Json), "Name and description in other languages, as JSON."),
};
export const SubscriptionTypeSchema = Schema.Struct({ ...SubscriptionTypeFields, readAt })
  .annotate({ description: "Kinds of messages contacts can opt in to or out of." })
  .pipe(Iceberg.identifier("id"));

export const TicketTypeAttributeFields = {
  id: field(Schema.String, "Attribute ID."),
  ticket_type_id: field(Id, "Ticket type in `ticket_types`."),
  name: field(Schema.String, "Name, as used in `ticket_attributes`."),
  description: field(Optional(Schema.String), "Description."),
  data_type: field(Optional(Schema.String), "Type, such as `string`, `list` or `files`."),
  input_options: field(Optional(Json), "Input settings and list choices, as JSON."),
  order: field(Optional(Schema.Int), "Position on the form."),
  required_to_create: field(Optional(Schema.Boolean), "Required for teammates."),
  required_to_create_for_contacts: field(Optional(Schema.Boolean), "Required for contacts."),
  visible_on_create: field(Optional(Schema.Boolean), "Shown when made."),
  visible_to_contacts: field(Optional(Schema.Boolean), "Shown to contacts."),
  default: field(Optional(Schema.Boolean), "Whether it is built in."),
  archived: field(Optional(Schema.Boolean), "Whether it is archived."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const TicketTypeAttributeSchema = Schema.Struct({ ...TicketTypeAttributeFields, readAt })
  .annotate({ description: "Fields of each ticket type." })
  .pipe(Iceberg.identifier("id"));

const TicketTypeFields = {
  id: field(Schema.String, "Ticket type ID."),
  category: field(Optional(Schema.String), "`Customer`, `Back-office` or `Tracker`."),
  name: field(Schema.String, "Name."),
  description: field(Optional(Schema.String), "Description."),
  icon: field(Optional(Schema.String), "Emoji icon."),
  archived: field(Optional(Schema.Boolean), "Whether it is archived."),
  is_internal: field(Optional(Schema.Boolean), "Whether only teammates see it."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const TicketTypeApi = Schema.Struct({
  ...TicketTypeFields,
  ticket_type_attributes: Optional(
    Schema.Struct({
      data: Schema.Array(Schema.Struct(TicketTypeAttributeFields)),
    }),
  ),
  ticket_states: Optional(Schema.Struct({ data: Schema.Array(Schema.Struct({ id: Id })) })),
});
export const TicketTypeSchema = Schema.Struct({
  ...TicketTypeFields,
  ticket_state_ids: field(Schema.Array(Schema.String), "States in `ticket_states` it can have."),
  readAt,
})
  .annotate({ description: "Ticket types." })
  .pipe(Iceberg.identifier("id"));

export const TicketStateFields = {
  id: field(Schema.String, "State ID."),
  category: field(
    Optional(Schema.String),
    "`submitted`, `in_progress`, `waiting_on_customer` or `resolved`.",
  ),
  internal_label: field(Optional(Schema.String), "Label teammates see."),
  external_label: field(Optional(Schema.String), "Label contacts see."),
  archived: field(Optional(Schema.Boolean), "Whether it is archived."),
};
export const TicketStateSchema = Schema.Struct({ ...TicketStateFields, readAt })
  .annotate({ description: "Ticket states." })
  .pipe(Iceberg.identifier("id"));

export const MacroFields = {
  id: field(Schema.String, "Macro ID."),
  name: field(Schema.String, "Name."),
  body: field(Optional(Schema.String), "Text, as HTML."),
  body_text: field(Optional(Schema.String), "Text, as plain text."),
  visible_to: field(Optional(Schema.String), "`everyone` or `specific_teams`."),
  visible_to_team_ids: field(Optional(IdList), "Teams in `teams` that see it."),
  available_on: field(Optional(Schema.Array(Schema.String)), "`inbox` and `messenger`."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const MacroSchema = Schema.Struct({ ...MacroFields, readAt })
  .annotate({ description: "Macros: saved replies teammates use." })
  .pipe(Iceberg.identifier("id"));

export const BrandFields = {
  id: field(Schema.String, "Brand ID."),
  name: field(Schema.String, "Name."),
  is_default: field(Optional(Schema.Boolean), "Whether it is the default brand."),
  help_center_id: field(Optional(Id), "Help center in `help_centers`."),
  default_address_settings_id: field(Optional(Id), "Sender email in `email_settings`."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const BrandSchema = Schema.Struct({ ...BrandFields, readAt })
  .annotate({ description: "Brands in the workspace." })
  .pipe(Iceberg.identifier("id"));

export const EmailSettingFields = {
  id: field(Schema.String, "Setting ID."),
  email: field(Schema.String, "Sender address."),
  verified: field(Optional(Schema.Boolean), "Whether it is verified."),
  domain: field(Optional(Schema.String), "Domain."),
  brand_id: field(Optional(Id), "Brand in `brands`."),
  forwarding_enabled: field(Optional(Schema.Boolean), "Whether forwarding is on."),
  forwarded_email_last_received_at: field(Optional(Time), "Last forwarded email."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const EmailSettingSchema = Schema.Struct({ ...EmailSettingFields, readAt })
  .annotate({ description: "Sender email addresses." })
  .pipe(Iceberg.identifier("id"));

export const AudienceFields = {
  id: field(Schema.String, "Audience ID."),
  name: field(Schema.String, "Name."),
  predicates: field(Optional(Json), "Rules for who is in it, as JSON."),
  role_predicates: field(Optional(Json), "Rules on contact role, as JSON."),
  created_at: field(Optional(Time), "Created."),
  updated_at: field(Optional(Time), "Last changed."),
};
export const AudienceSchema = Schema.Struct({ ...AudienceFields, readAt })
  .annotate({ description: "Saved audiences for content." })
  .pipe(Iceberg.identifier("id"));

export const ActivityLogApi = Schema.Struct({
  id: field(Schema.String, "Log entry ID."),
  activity_type: field(Schema.String, "What happened, such as `admin_login_success`."),
  activity_description: field(Optional(Schema.String), "What happened, in words."),
  performed_by: field(
    Optional(
      Schema.Struct({
        type: Optional(Schema.String),
        id: Optional(Id),
        email: Optional(Schema.String),
        ip: Optional(Schema.String),
      }),
    ),
    "Teammate who did it, with email and IP.",
  ),
  metadata: field(Optional(Json), "Details, as JSON."),
  created_at: field(Time, "When it happened."),
});
export const ActivityLogSchema = ActivityLogApi.annotate({
  description: "Teammate activity in the workspace, such as logins and setting changes.",
}).pipe(Iceberg.identifier("id"));
