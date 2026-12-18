import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Id, Optional, readAt, StringMap, Time } from "./shared";

export const CollectorFields = {
  id: field(Schema.String, "Collector ID."),
  survey_id: field(Schema.String, "Survey in `surveys`."),
  name: field(Optional(Schema.String), "Name."),
  type: field(
    Schema.String,
    "Type: `weblink`, `email`, `sms`, `popup_invitation`, `popup_survey` or `embedded_survey`.",
  ),
  status: field(Optional(Schema.String), "Status: `open`, `closed` or `new`."),
  url: field(Optional(Schema.String), "Survey link, for web link collectors."),
  response_count: field(Optional(Schema.Int), "Responses it collected."),
  anonymous_type: field(
    Optional(Schema.String),
    "What it hides: `not_anonymous`, `partially_anonymous` or `fully_anonymous`.",
  ),
  allow_multiple_responses: field(
    Optional(Schema.Boolean),
    "Whether one person can respond more than once.",
  ),
  edit_response_type: field(
    Optional(Schema.String),
    "When people can edit a response: `until_complete`, `never` or `always`.",
  ),
  response_limit: field(Optional(Schema.Int), "Responses it stops at."),
  close_date: field(Optional(Time), "Time it closes."),
  closed_page_message: field(Optional(Schema.String), "Text shown when it is closed."),
  redirect_type: field(Optional(Schema.String), "Where people go after the survey."),
  redirect_url: field(Optional(Schema.String), "Link people go to after the survey."),
  thank_you_page: field(
    Optional(
      Schema.Struct({ is_enabled: Optional(Schema.Boolean), message: Optional(Schema.String) }),
    ),
    "Custom thank-you page.",
  ),
  thank_you_message: field(Optional(Schema.String), "Thank-you text."),
  disqualification_type: field(Optional(Schema.String), "What disqualified people see."),
  disqualification_message: field(Optional(Schema.String), "Text for disqualified people."),
  disqualification_url: field(Optional(Schema.String), "Link for disqualified people."),
  display_survey_results: field(
    Optional(Schema.Boolean),
    "Whether people see the results when they finish.",
  ),
  password_enabled: field(Optional(Schema.Boolean), "Whether the survey needs a password."),
  respondent_authentication: field(Optional(Schema.Boolean), "Whether people must sign in."),
  sender_email: field(Optional(Schema.String), "Sender address, for email collectors."),
  date_created: field(Optional(Time), "Time it was created."),
  date_modified: field(Optional(Time), "Time it was last changed."),
};

export const CollectorSchema = Schema.Struct({ ...CollectorFields, readAt })
  .annotate({ description: "Collectors: the links, emails and SMS that gather responses." })
  .pipe(Iceberg.identifier("id"));

export const MessageFields = {
  id: field(Id, "Message ID."),
  type: field(Optional(Schema.String), "Type: `invite`, `reminder` or `thank_you`."),
  status: field(Optional(Schema.String), "Status, such as `not_sent` or `sent`."),
  subject: field(Optional(Schema.String), "Email subject."),
  body: field(Optional(Schema.String), "Email body as HTML, or the SMS text."),
  recipient_status: field(
    Optional(Schema.String),
    "Who a reminder or thank-you goes to, such as `has_not_responded`.",
  ),
  is_branding_enabled: field(Optional(Schema.Boolean), "Whether it has SurveyMonkey branding."),
  is_scheduled: field(Optional(Schema.Boolean), "Whether it is scheduled."),
  scheduled_date: field(Optional(Time), "Time it is scheduled to send."),
  date_created: field(Optional(Time), "Time it was created."),
};

export const MessageSchema = Schema.Struct({
  key: field(Schema.String, "Collector ID and message ID."),
  collector_id: field(Schema.String, "Collector in `collectors`."),
  ...MessageFields,
  readAt,
})
  .annotate({ description: "Invitations, reminders and thank-yous of email and SMS collectors." })
  .pipe(Iceberg.identifier("key"));

export const RecipientFields = {
  id: field(Id, "Recipient ID. Responses point to it with `recipient_id`."),
  email: field(Optional(Schema.String), "Email."),
  phone_number: field(Optional(Schema.String), "Phone number, for SMS."),
  mail_status: field(
    Optional(Schema.String),
    "Message status: `sent`, `not_sent` or `processing`.",
  ),
  survey_response_status: field(
    Optional(Schema.String),
    "Response: `not_responded`, `partially_responded` or `completely_responded`.",
  ),
  custom_fields: field(Optional(StringMap), "Contact custom fields, by field number."),
  extra_fields: field(Optional(StringMap), "Extra fields given when they were added."),
};

export const RecipientSchema = Schema.Struct({
  key: field(Schema.String, "Message ID and recipient ID."),
  collector_id: field(Schema.String, "Collector in `collectors`."),
  message_id: field(Schema.String, "Message in `collector_messages`."),
  ...RecipientFields,
  readAt,
})
  .annotate({ description: "People an email or SMS message was sent to." })
  .pipe(Iceberg.identifier("key"));
