import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { Context } from "./context";

import {
  CategoryFields,
  CategorySchema,
  LanguageFields,
  LanguageSchema,
  TeamTemplateFields,
  TeamTemplateSchema,
  TemplateFields,
  TemplateSchema,
} from "../schemas/library";
import { listSnapshot } from "./shared";

export const makeCategories = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "survey_categories",
    rowSchema: CategorySchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(CategoryFields), "/survey_categories")),
  });
});

export const makeTemplates = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "survey_templates",
    rowSchema: TemplateSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(TemplateFields), "/survey_templates")),
  });
});

export const makeTeamTemplates = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "team_survey_templates",
    rowSchema: TeamTemplateSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(TeamTemplateFields), "/team_survey_templates")),
  });
});

export const makeLanguages = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "survey_languages",
    rowSchema: LanguageSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(LanguageFields), "/survey_languages")),
  });
});
