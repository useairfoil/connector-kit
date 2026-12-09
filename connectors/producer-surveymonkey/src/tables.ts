import type { Schema } from "effect";

import {
  GroupMemberSchema,
  GroupSchema,
  RoleSchema,
  UserSchema,
  WebhookSchema,
  WorkgroupMemberSchema,
  WorkgroupSchema,
  WorkgroupShareSchema,
} from "./schemas/account";
import { CollectorSchema, MessageSchema, RecipientSchema } from "./schemas/collectors";
import {
  ContactFieldSchema,
  ContactListMemberSchema,
  ContactListSchema,
  ContactSchema,
} from "./schemas/contacts";
import {
  CategorySchema,
  LanguageSchema,
  TeamTemplateSchema,
  TemplateSchema,
} from "./schemas/library";
import { AnswerSchema, ResponseSchema } from "./schemas/responses";
import {
  FolderSchema,
  OptionSchema,
  PageSchema,
  QuestionSchema,
  SurveySchema,
} from "./schemas/surveys";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  surveys: SurveySchema,
  survey_pages: PageSchema,
  survey_questions: QuestionSchema,
  question_options: OptionSchema,
  responses: ResponseSchema,
  response_answers: AnswerSchema,
  collectors: CollectorSchema,
  collector_messages: MessageSchema,
  message_recipients: RecipientSchema,
  contacts: ContactSchema,
  contact_lists: ContactListSchema,
  contact_list_members: ContactListMemberSchema,
  contact_fields: ContactFieldSchema,
  survey_folders: FolderSchema,
  webhooks: WebhookSchema,
  users: UserSchema,
  groups: GroupSchema,
  group_members: GroupMemberSchema,
  workgroups: WorkgroupSchema,
  workgroup_members: WorkgroupMemberSchema,
  workgroup_shares: WorkgroupShareSchema,
  roles: RoleSchema,
  survey_categories: CategorySchema,
  survey_templates: TemplateSchema,
  team_survey_templates: TeamTemplateSchema,
  survey_languages: LanguageSchema,
};
