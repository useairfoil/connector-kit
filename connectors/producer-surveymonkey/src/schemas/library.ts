import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Optional, readAt } from "./shared";

export const CategoryFields = {
  id: field(Schema.String, "Category ID, such as `customer_feedback`."),
  name: field(Schema.String, "Name."),
};

export const CategorySchema = Schema.Struct({ ...CategoryFields, readAt })
  .annotate({ description: "SurveyMonkey's survey categories." })
  .pipe(Iceberg.identifier("id"));

export const TemplateFields = {
  id: field(Schema.String, "Template ID."),
  name: field(Optional(Schema.String), "Name."),
  title: field(Optional(Schema.String), "Survey title it starts with."),
  description: field(Optional(Schema.String), "Description."),
  category: field(Optional(Schema.String), "Category in `survey_categories`."),
  num_questions: field(Optional(Schema.Int), "Questions."),
  available: field(Optional(Schema.Boolean), "Whether the plan can use it."),
  preview_link: field(Optional(Schema.String), "Preview link."),
};

export const TemplateSchema = Schema.Struct({ ...TemplateFields, readAt })
  .annotate({ description: "SurveyMonkey's survey templates." })
  .pipe(Iceberg.identifier("id"));

export const TeamTemplateFields = {
  team_template_id: field(Schema.String, "Team template ID."),
  name: field(Optional(Schema.String), "Name."),
  survey_id: field(Optional(Schema.String), "Survey it was made from."),
};

export const TeamTemplateSchema = Schema.Struct({ ...TeamTemplateFields, readAt })
  .annotate({ description: "Templates the team made from its own surveys. Team plans only." })
  .pipe(Iceberg.identifier("team_template_id"));

export const LanguageFields = {
  id: field(Schema.String, "Language code, such as `en` or `fr_CA`."),
  name: field(Schema.String, "Name in English."),
  native_name: field(Optional(Schema.String), "Name in the language itself."),
};

export const LanguageSchema = Schema.Struct({ ...LanguageFields, readAt })
  .annotate({ description: "Languages a survey can be in." })
  .pipe(Iceberg.identifier("id"));
