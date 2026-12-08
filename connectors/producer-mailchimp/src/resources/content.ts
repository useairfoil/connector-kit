import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  FileFields,
  FileFolderFields,
  FileFolderSchema,
  FileSchema,
  LandingPageFields,
  LandingPageReportFields,
  LandingPageReportSchema,
  LandingPageSchema,
  SmsCampaignFields,
  SmsCampaignSchema,
  SurveyAnswerFields,
  SurveyAnswerSchema,
  SurveyFields,
  SurveyQuestionFields,
  SurveyQuestionSchema,
  SurveySchema,
  TemplateFields,
  TemplateFolderFields,
  TemplateFolderSchema,
  TemplateSchema,
  VerifiedDomainFields,
  VerifiedDomainSchema,
} from "../schemas/content";
import { daily, forEachParent, type ResourceContext, snapshot } from "./shared";

export const makeTemplates = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "templates",
    rowSchema: TemplateSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(TemplateFields), "/templates", { items: "templates" }),
    )),
  });
});

export const makeTemplateFolders = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "template_folders",
    rowSchema: TemplateFolderSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(TemplateFolderFields), "/template-folders", { items: "folders" }),
    )),
  });
});

export const makeFiles = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "files",
    rowSchema: FileSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(FileFields), "/file-manager/files", { items: "files" }),
    )),
  });
});

export const makeFileFolders = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "file_folders",
    rowSchema: FileFolderSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(FileFolderFields), "/file-manager/folders", { items: "folders" }),
    )),
  });
});

export const makeLandingPages = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "landing_pages",
    rowSchema: LandingPageSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(LandingPageFields), "/landing-pages", { items: "landing_pages" }),
    )),
  });
});

export const makeLandingPageReports = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "landing_page_reports",
    rowSchema: LandingPageReportSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(LandingPageReportFields), "/reporting/landing-pages", {
        items: "landing_pages",
      }),
    )),
  });
});

const SurveyApiSchema = Schema.Struct(SurveyFields);
const SurveyQuestionApiSchema = Schema.Struct(SurveyQuestionFields);

const surveys = ({ client }: ResourceContext) =>
  client.list(SurveyApiSchema, "/reporting/surveys", { items: "surveys" });

const surveyQuestions = (context: ResourceContext) =>
  forEachParent(surveys(context), (survey) =>
    context.client.list(SurveyQuestionApiSchema, `/reporting/surveys/${survey.id}/questions`, {
      items: "questions",
    }),
  );

export const makeSurveys = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "surveys",
    rowSchema: SurveySchema,
    version: "readAt",
    ...(yield* snapshot(surveys(context))),
  });
});

export const makeSurveyQuestions = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = surveyQuestions(context).pipe(
    Effect.map((questions) =>
      questions.map((question) => ({ key: `${question.survey_id}:${question.id}`, ...question })),
    ),
  );
  return Resource.entity({
    name: "survey_questions",
    rowSchema: SurveyQuestionSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeSurveyAnswers = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = forEachParent(surveyQuestions(context), (question) =>
    context.client
      .list(
        Schema.Struct(SurveyAnswerFields),
        `/reporting/surveys/${question.survey_id}/questions/${question.id}/answers`,
        { items: "answers" },
      )
      .pipe(
        Effect.map((answers) =>
          answers.map((answer) => ({
            key: `${question.survey_id}:${question.id}:${answer.id}`,
            survey_id: question.survey_id,
            question_id: question.id,
            ...answer,
          })),
        ),
      ),
  );
  return Resource.entity({
    name: "survey_answers",
    rowSchema: SurveyAnswerSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeSmsCampaigns = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "sms_campaigns",
    rowSchema: SmsCampaignSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(SmsCampaignFields), "/sms-campaigns", { items: "sms_campaigns" }),
    )),
  });
});

export const makeVerifiedDomains = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "verified_domains",
    rowSchema: VerifiedDomainSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(VerifiedDomainFields), "/verified-domains", { items: "domains" }),
    )),
  });
});
