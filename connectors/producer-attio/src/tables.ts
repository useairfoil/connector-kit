import type { Schema } from "effect";

import {
  CallRecordingSchema,
  CommentSchema,
  MeetingSchema,
  NoteSchema,
  TaskSchema,
} from "./schemas/activity";
import {
  ActivityRecordSchema,
  CompanySchema,
  CustomObjectRecordSchema,
  DealSchema,
  ListEntrySchema,
  PersonSchema,
  UserSchema,
  WorkspaceSchema,
} from "./schemas/records";
import {
  ActivitySchema,
  AttributeSchema,
  ListSchema,
  ObjectSchema,
  SelectOptionSchema,
  StatusSchema,
  ViewSchema,
  WebhookSchema,
  WorkspaceMemberSchema,
} from "./schemas/setup";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  workspace_members: WorkspaceMemberSchema,
  objects: ObjectSchema,
  lists: ListSchema,
  attributes: AttributeSchema,
  select_options: SelectOptionSchema,
  statuses: StatusSchema,
  views: ViewSchema,
  activities: ActivitySchema,
  webhooks: WebhookSchema,
  people: PersonSchema,
  companies: CompanySchema,
  deals: DealSchema,
  users: UserSchema,
  workspaces: WorkspaceSchema,
  custom_object_records: CustomObjectRecordSchema,
  list_entries: ListEntrySchema,
  activity_records: ActivityRecordSchema,
  notes: NoteSchema,
  tasks: TaskSchema,
  comments: CommentSchema,
  meetings: MeetingSchema,
  call_recordings: CallRecordingSchema,
};
