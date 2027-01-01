import { Demo } from "@useairfoil/connector-kit";

import {
  GroupMemberSchema,
  GroupSchema,
  RoleSchema,
  UserSchema,
  WebhookSchema,
  WorkgroupMemberSchema,
  WorkgroupSchema,
  WorkgroupShareSchema,
} from "../schemas/account";
import { CollectorSchema, MessageSchema, RecipientSchema } from "../schemas/collectors";
import {
  ContactFieldSchema,
  ContactListMemberSchema,
  ContactListSchema,
  ContactSchema,
} from "../schemas/contacts";
import {
  CategorySchema,
  LanguageSchema,
  TeamTemplateSchema,
  TemplateSchema,
} from "../schemas/library";
import { AnswerSchema, ResponseSchema } from "../schemas/responses";
import {
  FolderSchema,
  OptionSchema,
  PageSchema,
  QuestionSchema,
  SurveySchema,
} from "../schemas/surveys";

const table = Demo.table;

export const setupTables = [
  table({ name: "users", rowSchema: UserSchema, version: "readAt" }),
  table({ name: "groups", rowSchema: GroupSchema, version: "readAt" }),
  table({ name: "group_members", rowSchema: GroupMemberSchema, version: "readAt" }),
  table({ name: "roles", rowSchema: RoleSchema, version: "readAt" }),
  table({ name: "workgroups", rowSchema: WorkgroupSchema, version: "readAt" }),
  table({ name: "workgroup_members", rowSchema: WorkgroupMemberSchema, version: "readAt" }),
  table({ name: "survey_folders", rowSchema: FolderSchema, version: "readAt" }),
  table({ name: "survey_categories", rowSchema: CategorySchema, version: "readAt" }),
  table({ name: "survey_templates", rowSchema: TemplateSchema, version: "readAt" }),
  table({ name: "team_survey_templates", rowSchema: TeamTemplateSchema, version: "readAt" }),
  table({ name: "survey_languages", rowSchema: LanguageSchema, version: "readAt" }),
  table({ name: "contact_fields", rowSchema: ContactFieldSchema, version: "readAt" }),
  table({ name: "contact_lists", rowSchema: ContactListSchema, version: "readAt" }),
  table({ name: "contacts", rowSchema: ContactSchema, version: "readAt" }),
  table({ name: "contact_list_members", rowSchema: ContactListMemberSchema, version: "readAt" }),
  table({ name: "webhooks", rowSchema: WebhookSchema, version: "readAt" }),
] as const;

export const groupTables = [
  table({ name: "surveys", rowSchema: SurveySchema, version: "readAt" }),
  table({ name: "survey_pages", rowSchema: PageSchema, version: "readAt" }),
  table({ name: "survey_questions", rowSchema: QuestionSchema, version: "readAt" }),
  table({ name: "question_options", rowSchema: OptionSchema, version: "readAt" }),
  table({ name: "workgroup_shares", rowSchema: WorkgroupShareSchema, version: "readAt" }),
  table({ name: "collectors", rowSchema: CollectorSchema, version: "readAt" }),
  table({ name: "collector_messages", rowSchema: MessageSchema, version: "readAt" }),
  table({ name: "message_recipients", rowSchema: RecipientSchema, version: "readAt" }),
  table({ name: "responses", rowSchema: ResponseSchema, version: "date_modified" }),
  table({ name: "response_answers", rowSchema: AnswerSchema, version: "date_modified" }),
] as const;

export type SetupRows = Demo.DemoRows<typeof setupTables>;
export type GroupRows = Demo.DemoRows<typeof groupTables>;
