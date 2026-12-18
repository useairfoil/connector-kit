import { Demo } from "@useairfoil/connector-kit";

import {
  CallRecordingSchema,
  CommentSchema,
  MeetingSchema,
  NoteSchema,
  TaskSchema,
} from "../schemas/activity";
import {
  ActivityRecordSchema,
  CompanySchema,
  CustomObjectRecordSchema,
  DealSchema,
  ListEntrySchema,
  PersonSchema,
  UserSchema,
  WorkspaceSchema,
} from "../schemas/records";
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
} from "../schemas/setup";

export const setupTables = [
  Demo.table({ name: "workspace_members", rowSchema: WorkspaceMemberSchema, version: "readAt" }),
  Demo.table({ name: "objects", rowSchema: ObjectSchema, version: "readAt" }),
  Demo.table({ name: "lists", rowSchema: ListSchema, version: "readAt" }),
  Demo.table({ name: "attributes", rowSchema: AttributeSchema, version: "readAt" }),
  Demo.table({ name: "select_options", rowSchema: SelectOptionSchema, version: "readAt" }),
  Demo.table({ name: "statuses", rowSchema: StatusSchema, version: "readAt" }),
  Demo.table({ name: "views", rowSchema: ViewSchema, version: "readAt" }),
  Demo.table({ name: "activities", rowSchema: ActivitySchema, version: "readAt" }),
  Demo.table({ name: "webhooks", rowSchema: WebhookSchema, version: "readAt" }),
] as const;

export const groupTables = [
  Demo.table({ name: "companies", rowSchema: CompanySchema, version: "readAt" }),
  Demo.table({ name: "people", rowSchema: PersonSchema, version: "readAt" }),
  Demo.table({ name: "deals", rowSchema: DealSchema, version: "readAt" }),
  Demo.table({ name: "workspaces", rowSchema: WorkspaceSchema, version: "readAt" }),
  Demo.table({ name: "users", rowSchema: UserSchema, version: "readAt" }),
  Demo.table({
    name: "custom_object_records",
    rowSchema: CustomObjectRecordSchema,
    version: "readAt",
  }),
  Demo.table({ name: "list_entries", rowSchema: ListEntrySchema, version: "readAt" }),
  Demo.table({ name: "activity_records", rowSchema: ActivityRecordSchema, version: "readAt" }),
  Demo.table({ name: "notes", rowSchema: NoteSchema, version: "readAt" }),
  Demo.table({ name: "tasks", rowSchema: TaskSchema, version: "readAt" }),
  Demo.table({ name: "comments", rowSchema: CommentSchema, version: "readAt" }),
  Demo.table({ name: "meetings", rowSchema: MeetingSchema, version: "readAt" }),
  Demo.table({ name: "call_recordings", rowSchema: CallRecordingSchema, version: "readAt" }),
] as const;

export type SetupRows = Demo.DemoRows<typeof setupTables>;
export type Rows = Demo.DemoRows<typeof groupTables>;

const hourMs = 60 * 60 * 1000;

export const clock = ({ now }: Demo.DemoContext) => ({
  hoursAgo: (hours: number) => new Date(now.getTime() - hours * hourMs),
});

const hex = (value: number, length: number) => value.toString(16).padStart(length, "0");

/** A UUID made from a kind, a group and a number, so keys never clash. */
export const uuid = (kind: number, group = 0, n = 0) =>
  `${hex(group, 8)}-${hex(kind, 4)}-4${hex(n, 3)}-8a1c-5e2f7b9d0c3a`;

const workspaceId = uuid(0x1);
export const workspaceSlug = "northwind";
export const domain = "northwind.example";

// [first name, last name, access level]
export const members = [
  ["Maya", "Lindqvist", "admin"],
  ["Daniel", "Okafor", "member"],
  ["Priya", "Raman", "member"],
  ["Tom", "Becker", "member"],
] as const;
export const memberId = (member: number) => uuid(0x2, 0, member);
export const memberEmail = (member: number) => `${members[member][0].toLowerCase()}@${domain}`;
export const memberActor = (member: number) => ({
  type: "workspace-member",
  id: memberId(member),
});

// [slug, singular, plural, URL path]
export const objects = [
  ["people", "Person", "People", "person"],
  ["companies", "Company", "Companies", "company"],
  ["deals", "Deal", "Deals", "deals"],
  ["users", "User", "Users", "users"],
  ["workspaces", "Workspace", "Workspaces", "workspaces"],
  ["projects", "Project", "Projects", "custom"],
] as const;
type ObjectSlug = (typeof objects)[number][0];
const objectIndex = (slug: ObjectSlug) => objects.findIndex(([each]) => each === slug);
export const objectId = (slug: ObjectSlug) => uuid(0x3, 0, objectIndex(slug));
export const webUrl = (slug: ObjectSlug, recordId: string) =>
  `https://app.attio.com/${workspaceSlug}/${objects[objectIndex(slug)][3]}/${recordId}`;

export const listId = uuid(0x4);
export const activityId = uuid(0x5);

export type ParentKind = "objects" | "lists" | "activities";
export const parentIdOf = (kind: ParentKind, slug: string) =>
  kind === "lists"
    ? listId
    : kind === "activities"
      ? activityId
      : objectId(objects.find(([each]) => each === slug)?.[0] ?? "people");

// [parent kind, parent slug, attribute slug, title, type, multiselect]
export const attributes = [
  ["objects", "people", "name", "Name", "personal-name", false],
  ["objects", "people", "email_addresses", "Email addresses", "email-address", true],
  ["objects", "people", "job_title", "Job title", "text", false],
  ["objects", "people", "phone_numbers", "Phone numbers", "phone-number", true],
  ["objects", "people", "company", "Company", "record-reference", false],
  ["objects", "companies", "name", "Name", "text", false],
  ["objects", "companies", "domains", "Domains", "domain", true],
  ["objects", "companies", "categories", "Categories", "select", true],
  ["objects", "companies", "employee_range", "Employee range", "select", false],
  ["objects", "companies", "primary_location", "Primary location", "location", false],
  ["objects", "companies", "team", "Team", "record-reference", true],
  ["objects", "deals", "name", "Deal name", "text", false],
  ["objects", "deals", "stage", "Deal stage", "status", false],
  ["objects", "deals", "owner", "Deal owner", "actor-reference", false],
  ["objects", "deals", "value", "Deal value", "currency", false],
  ["objects", "deals", "associated_company", "Associated company", "record-reference", false],
  ["objects", "deals", "associated_people", "Associated people", "record-reference", true],
  ["objects", "users", "user_id", "ID", "text", false],
  ["objects", "users", "primary_email_address", "Email", "email-address", false],
  ["objects", "users", "person", "Person", "record-reference", false],
  ["objects", "users", "workspace", "Workspace", "record-reference", true],
  ["objects", "workspaces", "workspace_id", "ID", "text", false],
  ["objects", "workspaces", "name", "Name", "text", false],
  ["objects", "workspaces", "company", "Company", "record-reference", false],
  ["objects", "projects", "name", "Name", "text", false],
  ["objects", "projects", "phase", "Phase", "select", false],
  ["objects", "projects", "company", "Company", "record-reference", false],
  ["lists", "key_accounts", "stage", "Stage", "status", false],
  ["lists", "key_accounts", "priority", "Priority", "select", false],
  ["activities", "phone_calls", "title", "Title", "text", false],
  ["activities", "phone_calls", "direction", "Direction", "select", false],
  ["activities", "phone_calls", "timestamp", "Timestamp", "timestamp", false],
  ["activities", "phone_calls", "participants", "Participants", "record-reference", true],
  ["activities", "phone_calls", "linked_records", "Linked records", "record-reference", true],
] as const;

const attributeIndex = (parent: string, slug: string) =>
  attributes.findIndex(([, each, attribute]) => each === parent && attribute === slug);
export const attributeId = (parent: string, slug: string) =>
  uuid(0x8, 0, attributeIndex(parent, slug));

// Select and status choices: [parent slug, attribute slug, titles]
export const choices = [
  ["deals", "stage", ["Lead", "In Progress", "Won 🎉", "Lost"]],
  ["companies", "categories", ["SaaS", "B2B", "Fintech", "Logistics", "Retail"]],
  ["companies", "employee_range", ["1-10", "11-50", "51-250", "251-1K", "1K-5K"]],
  ["projects", "phase", ["Discovery", "Build", "Live"]],
  ["key_accounts", "stage", ["Onboarding", "Active", "At risk"]],
  ["key_accounts", "priority", ["High", "Medium", "Low"]],
  ["phone_calls", "direction", ["Inbound", "Outbound"]],
] as const;

const choiceIndex = (parent: string, slug: string) =>
  choices.findIndex(([each, attribute]) => each === parent && attribute === slug);
export const choiceId = (parent: string, slug: string, title: string) => {
  const index = choiceIndex(parent, slug);
  const titles: ReadonlyArray<string> = choices[index][2];
  return uuid(0x6, index, titles.indexOf(title));
};

export const value = (
  attributeType: string,
  fields: Readonly<Record<string, unknown>>,
  at: Date,
  member = 0,
) => ({
  active_from: at.toISOString(),
  active_until: null,
  created_by_actor: memberActor(member),
  ...fields,
  attribute_type: attributeType,
});

export const values = (entries: Readonly<Record<string, ReadonlyArray<object>>>) =>
  new Map(Object.entries(entries).map(([slug, list]) => [slug, JSON.stringify(list)]));

export const text = (text: string, at: Date) => value("text", { value: text }, at);

export const reference = (object: ObjectSlug, recordId: string, at: Date) =>
  value("record-reference", { target_object: object, target_record_id: recordId }, at);

const attributeKey = (kind: ParentKind, parent: string, slug: string) => ({
  workspace_id: workspaceId,
  object_id: parentIdOf(kind, parent),
  attribute_id: attributeId(parent, slug),
});

export const option = (kind: ParentKind, parent: string, slug: string, title: string, at: Date) =>
  value(
    "select",
    {
      option: {
        id: { ...attributeKey(kind, parent, slug), option_id: choiceId(parent, slug, title) },
        title,
        is_archived: false,
      },
    },
    at,
  );

export const status = (kind: ParentKind, parent: string, slug: string, title: string, at: Date) =>
  value(
    "status",
    {
      status: {
        id: { ...attributeKey(kind, parent, slug), status_id: choiceId(parent, slug, title) },
        title,
        is_archived: false,
        target_time_in_status: null,
        celebration_enabled: title === "Won 🎉",
      },
    },
    at,
  );
