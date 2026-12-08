import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

export const TemplateFields = {
  id: field(Long, "Template ID."),
  type: field(Schema.String, "Type: `user`, `base` or `gallery`."),
  name: field(Schema.String, "Name."),
  drag_and_drop: field(Schema.Boolean, "Whether it uses the drag-and-drop editor."),
  responsive: field(Schema.Boolean, "Whether it adapts to screen size."),
  category: field(Optional(Schema.String), "Gallery category."),
  date_created: field(Timestamp, "Time it was created."),
  date_edited: field(Schema.optional(Timestamp), "Time it was edited."),
  created_by: field(Optional(Schema.String), "Login name of the creator."),
  edited_by: field(Optional(Schema.String), "Login name of the last editor."),
  active: field(
    Schema.Boolean,
    "Whether it is active. Mailchimp marks user templates inactive instead of deleting them.",
  ),
  folder_id: field(Optional(Schema.String), "Folder in `template_folders`."),
  thumbnail: field(Optional(Schema.String), "Thumbnail link."),
  share_url: field(Optional(Schema.String), "Share link."),
  content_type: field(Optional(Schema.String), "How the content is made."),
};

export const TemplateSchema = Schema.Struct({ ...TemplateFields, readAt })
  .annotate({ description: "Email templates, including Mailchimp's base templates." })
  .pipe(Iceberg.identifier("id"));

export const TemplateFolderFields = {
  id: field(Schema.String, "Folder ID."),
  name: field(Schema.String, "Name."),
  count: field(Schema.Int, "Templates in the folder."),
};

export const TemplateFolderSchema = Schema.Struct({ ...TemplateFolderFields, readAt })
  .annotate({ description: "Template folders." })
  .pipe(Iceberg.identifier("id"));

export const FileFields = {
  id: field(Long, "File ID."),
  folder_id: field(Optional(Long), "Folder in `file_folders`."),
  type: field(Schema.String, "Type: `image` or `file`."),
  name: field(Schema.String, "Name."),
  full_size_url: field(Schema.String, "Link to the file."),
  thumbnail_url: field(Optional(Schema.String), "Link to the thumbnail."),
  size: field(Schema.Int, "Size in bytes."),
  created_at: field(Timestamp, "Time it was uploaded."),
  created_by: field(Optional(Schema.String), "Login name of the uploader."),
  width: field(Optional(Schema.Int), "Image width."),
  height: field(Optional(Schema.Int), "Image height."),
};

export const FileSchema = Schema.Struct({ ...FileFields, readAt })
  .annotate({ description: "Images and files in the File Manager." })
  .pipe(Iceberg.identifier("id"));

export const FileFolderFields = {
  id: field(Long, "Folder ID."),
  name: field(Schema.String, "Name."),
  file_count: field(Schema.Int, "Files in the folder."),
  created_at: field(Timestamp, "Time it was created."),
  created_by: field(Optional(Schema.String), "Login name of the creator."),
};

export const FileFolderSchema = Schema.Struct({ ...FileFolderFields, readAt })
  .annotate({ description: "File Manager folders." })
  .pipe(Iceberg.identifier("id"));

export const LandingPageFields = {
  id: field(Schema.String, "Landing page ID."),
  name: field(Schema.String, "Internal name."),
  title: field(Optional(Schema.String), "Title in the browser."),
  description: field(Optional(Schema.String), "Description."),
  template_id: field(Optional(Long), "Template ID."),
  status: field(Schema.String, "Status: `published`, `unpublished` or `draft`."),
  list_id: field(Optional(Schema.String), "Audience in `lists`."),
  store_id: field(Optional(Schema.String), "Store in `stores`."),
  web_id: field(Long, "ID in the Mailchimp web app."),
  created_by_source: field(Optional(Schema.String), "Made on web or mobile."),
  url: field(Optional(Schema.String), "Published link."),
  created_at: field(Timestamp, "Time it was created."),
  published_at: field(Schema.optional(Timestamp), "Time it was published."),
  unpublished_at: field(Schema.optional(Timestamp), "Time it was unpublished."),
  updated_at: field(Timestamp, "Time it changed."),
  tracking: field(Schema.optional(Json), "Tracking settings, as JSON."),
};

export const LandingPageSchema = Schema.Struct({ ...LandingPageFields, readAt })
  .annotate({ description: "Landing pages." })
  .pipe(Iceberg.identifier("id"));

export const LandingPageReportFields = {
  id: field(Schema.String, "Landing page in `landing_pages`."),
  name: field(Schema.String, "Internal name."),
  title: field(Optional(Schema.String), "Title in the browser."),
  url: field(Optional(Schema.String), "Link."),
  published_at: field(Schema.optional(Timestamp), "Time it was published."),
  unpublished_at: field(Schema.optional(Timestamp), "Time it was unpublished."),
  status: field(Schema.String, "Status."),
  list_id: field(Optional(Schema.String), "Audience in `lists`."),
  visits: field(Schema.Int, "Visits."),
  unique_visits: field(Schema.Int, "Unique visits."),
  subscribes: field(Schema.Int, "Signups."),
  clicks: field(Schema.Int, "Clicks."),
  conversion_rate: field(Schema.Finite, "Share of visitors who signed up."),
  timeseries: field(
    Schema.optional(Json),
    "Clicks and visits of the last days and weeks, as JSON.",
  ),
  ecommerce: field(Schema.optional(Json), "Store results, as JSON."),
  signup_tags: field(Schema.optional(Json), "Tags added on signup, as JSON."),
};

export const LandingPageReportSchema = Schema.Struct({ ...LandingPageReportFields, readAt })
  .annotate({ description: "Report of each landing page." })
  .pipe(Iceberg.identifier("id"));

export const SurveyFields = {
  id: field(Schema.String, "Survey ID."),
  web_id: field(Long, "ID in the Mailchimp web app."),
  list_id: field(Schema.String, "Audience in `lists`."),
  list_name: field(Optional(Schema.String), "Audience name."),
  title: field(Schema.String, "Title."),
  url: field(Optional(Schema.String), "Link."),
  status: field(Schema.String, "Status: `published` or `unpublished`."),
  published_at: field(Schema.optional(Timestamp), "Time it was published."),
  created_at: field(Timestamp, "Time it was created."),
  updated_at: field(Timestamp, "Time it changed."),
  total_responses: field(Schema.Int, "Responses."),
};

export const SurveySchema = Schema.Struct({ ...SurveyFields, readAt })
  .annotate({ description: "Surveys and their response counts." })
  .pipe(Iceberg.identifier("id"));

export const SurveyQuestionFields = {
  id: field(Schema.String, "Question ID."),
  survey_id: field(Schema.String, "Survey in `surveys`."),
  query: field(Schema.String, "Question text."),
  type: field(Schema.String, "Type, such as `pickOne`, `range` or `text`."),
  total_responses: field(Schema.Int, "Responses."),
  is_required: field(Schema.Boolean, "Whether an answer is required."),
  average_rating: field(Optional(Schema.Finite), "Average rating, for range questions."),
  options: field(Schema.optional(Json), "Choices and how often each was picked, as JSON."),
  merge_field: field(Schema.optional(Json), "Merge field the answer fills, as JSON."),
  contact_counts: field(
    Schema.optional(Json),
    "New, known and unknown contacts, for email questions, as JSON.",
  ),
};

export const SurveyQuestionSchema = Schema.Struct({
  key: field(Schema.String, "Survey ID and question ID."),
  ...SurveyQuestionFields,
  readAt,
})
  .annotate({ description: "Questions of each survey, with their results." })
  .pipe(Iceberg.identifier("key"));

export const SurveyAnswerFields = {
  id: field(Schema.String, "Answer ID."),
  value: field(Optional(Schema.String), "Answer text."),
  response_id: field(Schema.String, "Response the answer is part of."),
  submitted_at: field(Timestamp, "Time the response was sent."),
  contact: field(
    Schema.optional(
      Schema.Struct({
        email_id: field(Optional(Schema.String), "Member in `list_members`."),
        contact_id: field(Optional(Schema.String), "Contact ID."),
        status: field(Optional(Schema.String), "Contact status."),
        email: field(Optional(Schema.String), "Email."),
        phone: field(Optional(Schema.String), "SMS phone."),
        full_name: field(Optional(Schema.String), "Full name."),
      }),
    ),
    "Who answered.",
  ),
  is_new_contact: field(Schema.Boolean, "Whether the survey added the contact."),
};

export const SurveyAnswerSchema = Schema.Struct({
  key: field(Schema.String, "Survey ID, question ID and answer ID."),
  survey_id: field(Schema.String, "Survey in `surveys`."),
  question_id: field(Schema.String, "Question in `survey_questions`."),
  ...SurveyAnswerFields,
  readAt,
})
  .annotate({ description: "Answers to each survey question." })
  .pipe(Iceberg.identifier("key"));

export const SmsCampaignFields = {
  id: field(Schema.String, "SMS campaign ID."),
  web_id: field(Schema.String, "ID in the Mailchimp web app."),
  name: field(Schema.String, "Name."),
  status: field(Schema.String, "Status."),
  channel: field(Schema.String, "Channel: `sms` or `whatsapp`."),
  list_id: field(Optional(Long), "Numeric audience ID. Not the ID in `lists`."),
  recipient_count: field(Optional(Schema.Int), "Recipients."),
  create_time: field(Timestamp, "Time it was created."),
  send_time: field(Schema.optional(Timestamp), "Time it sends."),
  updated_at: field(Schema.optional(Timestamp), "Time it changed."),
  expire_time: field(Schema.optional(Timestamp), "Time it stops sending."),
  is_send_now: field(Schema.optional(Schema.Boolean), "Whether it sends right away."),
  folder_id: field(Optional(Schema.String), "Folder ID."),
  segments: field(Schema.optional(Json), "Segments it goes to, as JSON."),
  excluded_segments: field(Schema.optional(Json), "Segments left out, as JSON."),
};

export const SmsCampaignSchema = Schema.Struct({ ...SmsCampaignFields, readAt })
  .annotate({ description: "SMS and WhatsApp campaigns." })
  .pipe(Iceberg.identifier("id"));

export const VerifiedDomainFields = {
  domain: field(Schema.String, "Domain."),
  verified: field(Schema.Boolean, "Whether it is verified for sending."),
  authenticated: field(Schema.Boolean, "Whether domain authentication is on."),
  verification_email: field(Optional(Schema.String), "Email that got the verification code."),
  verification_sent: field(Schema.optional(Timestamp), "Time the code was sent."),
  status: field(Schema.optional(Schema.String), "Status, such as `VERIFIED` or `AUTHENTICATED`."),
  is_free_email_provider: field(
    Schema.optional(Schema.Boolean),
    "Whether it is a free email provider.",
  ),
};

export const VerifiedDomainSchema = Schema.Struct({ ...VerifiedDomainFields, readAt })
  .annotate({ description: "Sending domains." })
  .pipe(Iceberg.identifier("domain"));
