import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

const workflowId = field(Schema.String, "Automation in `automations`.");

const reportSummary = field(
  Schema.optional(
    Schema.Struct({
      opens: field(Schema.Int, "Opens."),
      unique_opens: field(Schema.Int, "Unique opens."),
      open_rate: field(Schema.Finite, "Unique opens over deliveries."),
      clicks: field(Schema.Int, "Clicks."),
      subscriber_clicks: field(Schema.Int, "Unique clickers."),
      click_rate: field(Schema.Finite, "Unique clicks over deliveries."),
    }),
  ),
  "Report summary.",
);

const recipients = {
  list_id: field(Optional(Schema.String), "Audience in `lists`."),
  list_is_active: field(Schema.optional(Schema.Boolean), "Whether the audience still exists."),
  list_name: field(Optional(Schema.String), "Audience name."),
  segment_opts: field(Schema.optional(Json), "Segment options, as JSON."),
};

export const AutomationFields = {
  id: field(Schema.String, "Automation ID."),
  create_time: field(Timestamp, "Time it was created."),
  start_time: field(Schema.optional(Timestamp), "Time it was started."),
  status: field(Schema.String, "Status: `save`, `paused` or `sending`."),
  emails_sent: field(Schema.Int, "Emails sent."),
  recipients: field(
    Schema.Struct({
      ...recipients,
      store_id: field(Optional(Schema.String), "Store in `stores`."),
    }),
    "Audience the automation sends to.",
  ),
  settings: field(
    Schema.Struct({
      title: field(Optional(Schema.String), "Title."),
      from_name: field(Optional(Schema.String), "From name."),
      reply_to: field(Optional(Schema.String), "Reply-to email."),
      to_name: field(Optional(Schema.String), "To name."),
    }),
    "Sender settings.",
  ),
  tracking: field(Schema.optional(Json), "Tracking options, as JSON."),
  trigger_settings: field(Schema.optional(Json), "Trigger, such as `welcomeSeries`, as JSON."),
  report_summary: reportSummary,
};

export const AutomationSchema = Schema.Struct({ ...AutomationFields, readAt })
  .annotate({ description: "Classic automations." })
  .pipe(Iceberg.identifier("id"));

export const AutomationEmailFields = {
  id: field(Schema.String, "Automation email ID."),
  web_id: field(Long, "ID in the Mailchimp web app."),
  workflow_id: workflowId,
  position: field(Schema.Int, "Position in the automation."),
  delay: field(Schema.optional(Json), "When it sends after its trigger, as JSON."),
  create_time: field(Timestamp, "Time it was created."),
  start_time: field(Schema.optional(Timestamp), "Time it was started."),
  archive_url: field(Optional(Schema.String), "Link to the web version."),
  status: field(Schema.String, "Status: `save`, `paused` or `sending`."),
  emails_sent: field(Schema.Int, "Emails sent."),
  send_time: field(Schema.optional(Timestamp), "Time it last sent."),
  content_type: field(Optional(Schema.String), "How the content is made."),
  recipients: field(
    Schema.Struct({
      ...recipients,
      segment_text: field(Optional(Schema.String), "Description of the segment used."),
      recipient_count: field(Schema.optional(Schema.Int), "Recipients."),
    }),
    "Audience the email sends to.",
  ),
  settings: field(
    Schema.Struct({
      subject_line: field(Optional(Schema.String), "Subject."),
      preview_text: field(Optional(Schema.String), "Preview text."),
      title: field(Optional(Schema.String), "Title."),
      from_name: field(Optional(Schema.String), "From name."),
      reply_to: field(Optional(Schema.String), "Reply-to email."),
      template_id: field(Optional(Long), "Template in `templates`."),
    }),
    "Subject and sender.",
  ),
  tracking: field(Schema.optional(Json), "Tracking options, as JSON."),
  trigger_settings: field(Schema.optional(Json), "Trigger, as JSON."),
  report_summary: reportSummary,
};

export const AutomationEmailSchema = Schema.Struct({ ...AutomationEmailFields, readAt })
  .annotate({ description: "Emails in each classic automation." })
  .pipe(Iceberg.identifier("id"));

export const AutomationQueueFields = {
  id: field(Schema.String, "Member in `list_members`."),
  workflow_id: workflowId,
  email_id: field(Schema.String, "Email in `automation_emails`."),
  list_id: field(Schema.String, "Audience in `lists`."),
  email_address: field(Schema.String, "Email."),
  next_send: field(Timestamp, "Time of the next send."),
};

export const AutomationQueueSchema = Schema.Struct({
  key: field(Schema.String, "Automation email ID and member ID."),
  ...AutomationQueueFields,
  readAt,
})
  .annotate({ description: "Contacts waiting for each automation email." })
  .pipe(Iceberg.identifier("key"));

export const RemovedSubscriberFields = {
  id: field(Schema.String, "Member in `list_members`."),
  workflow_id: workflowId,
  list_id: field(Schema.String, "Audience in `lists`."),
  email_address: field(Schema.String, "Email."),
};

export const RemovedSubscriberSchema = Schema.Struct({
  key: field(Schema.String, "Automation ID and member ID."),
  ...RemovedSubscriberFields,
  readAt,
})
  .annotate({ description: "Contacts removed from each classic automation." })
  .pipe(Iceberg.identifier("key"));
