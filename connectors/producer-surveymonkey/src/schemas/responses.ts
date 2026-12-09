import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, StringMap, Time } from "./shared";

const dateModified = field(Time, "Time it was last changed. Orders the updates.");

const ResponseFields = {
  id: field(Schema.String, "Response ID."),
  survey_id: field(Schema.String, "Survey in `surveys`."),
  collector_id: field(Optional(Schema.String), "Collector in `collectors`."),
  recipient_id: field(
    Optional(Schema.String),
    "Recipient in `message_recipients`, for email and SMS collectors. Empty otherwise.",
  ),
  response_status: field(
    Schema.String,
    "Status: `completed`, `partial`, `overquota` or `disqualified`.",
  ),
  collection_mode: field(
    Optional(Schema.String),
    "How it was taken: `default`, `preview`, `data_entry`, `survey_preview` or `edit`.",
  ),
  total_time: field(Optional(Schema.Int), "Seconds spent on the survey."),
  language: field(Optional(Schema.String), "Language it was taken in."),
  ip_address: field(
    Optional(Schema.String),
    "IP address it was taken from. Empty when the collector is anonymous.",
  ),
  first_name: field(Optional(Schema.String), "Recipient's first name, for email collectors."),
  last_name: field(Optional(Schema.String), "Recipient's last name, for email collectors."),
  email_address: field(Optional(Schema.String), "Recipient's email, for email collectors."),
  custom_value: field(Optional(Schema.String), "Custom value from the survey link."),
  custom_variables: field(Optional(StringMap), "Custom variable values from the survey link."),
  metadata: field(Optional(Json), "Extra data, such as the contact it came from."),
  page_path: field(Optional(Json), "Pages the respondent saw, in order."),
  logic_path: field(Optional(Json), "Logic branches the respondent took."),
  analyze_url: field(Optional(Schema.String), "Link to it in SurveyMonkey."),
  date_created: field(Time, "Time it was started."),
};

const AnswerFields = {
  choice_id: field(Optional(Schema.String), "Choice picked, in `question_options`."),
  row_id: field(Optional(Schema.String), "Matrix row, in `question_options`."),
  col_id: field(Optional(Schema.String), "Matrix column, in `question_options`."),
  other_id: field(Optional(Schema.String), "Other option, in `question_options`."),
  text: field(Optional(Schema.String), "Text typed in."),
  simple_text: field(Optional(Schema.String), "The answer as text, such as `Speed | Great`."),
  choice_metadata: field(
    Optional(Schema.Struct({ weight: Optional(Schema.String) })),
    "Weight of the choice picked, for rating questions.",
  ),
  download_url: field(
    Optional(Schema.String),
    "File link, for file upload questions. It stops working about 12 hours after the read.",
  ),
  content_type: field(Optional(Schema.String), "File type, for file upload questions."),
  tag_data: field(Optional(Json), "Tags and sentiment on open answers."),
};

/** `GET /surveys/{id}/responses/bulk?simple=true`. */
export const ResponseApi = Schema.Struct({
  ...ResponseFields,
  date_modified: dateModified,
  pages: Schema.Array(
    Schema.Struct({
      id: Schema.String,
      questions: Schema.Array(
        Schema.Struct({
          id: Schema.String,
          variable_id: Optional(Schema.String),
          answers: Schema.Array(Schema.Struct(AnswerFields)),
        }),
      ),
    }),
  ),
});

export const ResponseSchema = Schema.Struct({ ...ResponseFields, date_modified: dateModified })
  .annotate({ description: "Survey responses. The answers are in `response_answers`." })
  .pipe(Iceberg.identifier("id"));

export const AnswerSchema = Schema.Struct({
  key: field(Schema.String, "Response ID, question ID and the answer's place in the question."),
  response_id: field(Schema.String, "Response in `responses`."),
  survey_id: field(Schema.String, "Survey in `surveys`."),
  page_id: field(Schema.String, "Page in `survey_pages`."),
  question_id: field(Schema.String, "Question in `survey_questions`."),
  variable_id: field(Optional(Schema.String), "A/B test wording the respondent saw."),
  ...AnswerFields,
  date_modified: field(
    Time,
    "Time the response was last changed. Orders the updates. An answer with an older time than its response was removed.",
  ),
})
  .annotate({ description: "Answers, one row per choice picked or text typed." })
  .pipe(Iceberg.identifier("key"));
