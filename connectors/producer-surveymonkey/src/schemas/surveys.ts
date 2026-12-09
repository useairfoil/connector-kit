import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Id, Json, Optional, StringMap, Time, readAt } from "./shared";

const detailsReadAt = field(
  Schema.Date,
  "Time the connector read the survey's details. They are read again when the survey changes. A row with an older `readAt` than the newest for its survey was removed from the survey.",
);

export const SurveyFields = {
  id: field(Schema.String, "Survey ID."),
  title: field(Schema.String, "Title."),
  nickname: field(Optional(Schema.String), "Nickname, shown only to the owner."),
  owner: field(Optional(Schema.String), "User ID of the owner."),
  is_owner: field(Optional(Schema.Boolean), "Whether the token's user owns the survey."),
  language: field(Optional(Schema.String), "Language code, such as `en`. See `survey_languages`."),
  category: field(Optional(Schema.String), "Category ID, if any. See `survey_categories`."),
  folder_id: field(Optional(Schema.String), "Folder in `survey_folders`. `0` means no folder."),
  theme_id: field(Optional(Id), "Theme ID."),
  template_id: field(Optional(Id), "Template in `survey_templates` it was made from."),
  question_count: field(Optional(Schema.Int), "Questions in the survey."),
  page_count: field(Optional(Schema.Int), "Pages in the survey."),
  response_count: field(
    Optional(Schema.Int),
    "Responses, as SurveyMonkey reports it. It can lag behind `responses`.",
  ),
  footer: field(Optional(Schema.Boolean), "Whether the SurveyMonkey footer is shown."),
  custom_variables: field(
    Optional(StringMap),
    "Custom variables by name, with their labels. Responses fill them from the link.",
  ),
  buttons_text: field(
    Optional(
      Schema.Struct({
        next_button: Optional(Schema.String),
        prev_button: Optional(Schema.String),
        done_button: Optional(Schema.String),
        exit_button: Optional(Schema.String),
      }),
    ),
    "Button labels.",
  ),
  date_created: field(Time, "Time it was created."),
  date_modified: field(Time, "Time it was last changed."),
  preview: field(Optional(Schema.String), "Preview link."),
  edit_url: field(Optional(Schema.String), "Link to edit it in SurveyMonkey."),
  collect_url: field(Optional(Schema.String), "Link to its collectors in SurveyMonkey."),
  analyze_url: field(Optional(Schema.String), "Link to its results in SurveyMonkey."),
  summary_url: field(Optional(Schema.String), "Link to its summary in SurveyMonkey."),
};

export const SurveySchema = Schema.Struct({ ...SurveyFields, readAt })
  .annotate({ description: "Surveys the token's user owns or that are shared with them." })
  .pipe(Iceberg.identifier("id"));

export const PageFields = {
  id: field(Schema.String, "Page ID."),
  title: field(Optional(Schema.String), "Title."),
  description: field(Optional(Schema.String), "Text under the title."),
  position: field(Schema.Int, "Place in the survey, from 1."),
  question_count: field(Optional(Schema.Int), "Questions on the page."),
};

export const PageSchema = Schema.Struct({
  ...PageFields,
  survey_id: field(Schema.String, "Survey in `surveys`."),
  readAt: detailsReadAt,
})
  .annotate({ description: "Survey pages." })
  .pipe(Iceberg.identifier("id"));

const Heading = Schema.Struct({
  heading: field(Optional(Schema.String), "Question text."),
  description: field(Optional(Schema.String), "Text under the question."),
  image: field(Optional(Json), "Image shown with the question."),
  random_assignment: field(
    Optional(Json),
    "For A/B tests: the share of respondents who see this wording.",
  ),
});

export const QuestionFields = {
  id: field(Schema.String, "Question ID."),
  position: field(Schema.Int, "Place on the page, from 1."),
  visible: field(Optional(Schema.Boolean), "Whether respondents see it."),
  family: field(
    Schema.String,
    "Kind: `single_choice`, `multiple_choice`, `matrix`, `open_ended`, `demographic`, `datetime`, `presentation` and more.",
  ),
  subtype: field(Optional(Schema.String), "Variant of the family, such as `vertical` or `rating`."),
  headings: field(
    Schema.Array(Heading),
    "Question text. More than one for A/B tests of the wording.",
  ),
  required: field(Optional(Json), "Rule for a required answer, if any."),
  validation: field(Optional(Json), "Rule that checks the answer, if any."),
  forced_ranking: field(Optional(Schema.Boolean), "Whether each choice can be picked only once."),
  sorting: field(Optional(Json), "How the choices are ordered, if not as listed."),
  layout: field(Optional(Json), "Layout settings."),
  display_options: field(Optional(Json), "Settings for special displays, such as star ratings."),
};

export const QuestionSchema = Schema.Struct({
  ...QuestionFields,
  page_id: field(Schema.String, "Page in `survey_pages`."),
  survey_id: field(Schema.String, "Survey in `surveys`."),
  readAt: detailsReadAt,
})
  .annotate({
    description: "Survey questions. Their choices, rows and columns are in `question_options`.",
  })
  .pipe(Iceberg.identifier("id"));

export const OptionFields = {
  id: field(Schema.String, "Option ID. Answers in `response_answers` point to it."),
  position: field(Optional(Schema.Int), "Place in the list, from 1."),
  visible: field(Optional(Schema.Boolean), "Whether respondents see it."),
  text: field(Optional(Schema.String), "Text."),
  description: field(Optional(Schema.String), "Text under the option."),
  weight: field(Optional(Schema.Finite), "Score of a rating choice."),
  is_na: field(Optional(Schema.Boolean), "Whether it is the N/A choice."),
  quiz_options: field(
    Optional(Schema.Struct({ score: Optional(Schema.Finite) })),
    "Quiz points for picking it.",
  ),
};

const ChoiceApi = Schema.Struct(OptionFields);

/** A question's `answers`. Menu matrix columns hold their own choices. */
export const AnswersApi = Schema.Struct({
  choices: Schema.optional(Schema.Array(ChoiceApi)),
  rows: Schema.optional(Schema.Array(ChoiceApi)),
  cols: Schema.optional(
    Schema.Array(
      Schema.Struct({ ...OptionFields, choices: Schema.optional(Schema.Array(ChoiceApi)) }),
    ),
  ),
  other: Schema.optional(ChoiceApi),
});

export const OptionSchema = Schema.Struct({
  key: field(
    Schema.String,
    "Question ID and option ID, with the column ID between them for menu matrix choices.",
  ),
  ...OptionFields,
  kind: field(
    Schema.String,
    "What it is: `choice`, `row`, `col` (matrix column) or `other` (the free-text option).",
  ),
  col_id: field(Optional(Schema.String), "For choices in a menu matrix: their column."),
  question_id: field(Schema.String, "Question in `survey_questions`."),
  survey_id: field(Schema.String, "Survey in `surveys`."),
  readAt: detailsReadAt,
})
  .annotate({
    description: "Choices, matrix rows and columns, and the other option of each question.",
  })
  .pipe(Iceberg.identifier("key"));

/** `GET /surveys/{id}/details`. */
export const DetailsApi = Schema.Struct({
  ...SurveyFields,
  pages: Schema.Array(
    Schema.Struct({
      ...PageFields,
      questions: Schema.Array(
        Schema.Struct({ ...QuestionFields, answers: Schema.optional(AnswersApi) }),
      ),
    }),
  ),
});

export const FolderFields = {
  id: field(Schema.String, "Folder ID."),
  title: field(Schema.String, "Name."),
  num_surveys: field(Optional(Schema.Int), "Surveys in the folder."),
};

export const FolderSchema = Schema.Struct({ ...FolderFields, readAt })
  .annotate({ description: "Survey folders." })
  .pipe(Iceberg.identifier("id"));
