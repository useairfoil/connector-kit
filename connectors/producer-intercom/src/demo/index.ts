import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { CompanyNoteSchema, CompanySchema } from "../schemas/companies";
import {
  ContactActivitySchema,
  ContactNoteSchema,
  ContactSchema,
  ContactSegmentSchema,
  DataEventSchema,
} from "../schemas/contacts";
import {
  ArticleSchema,
  ArticleVersionSchema,
  CollectionSchema,
  ContentImportSourceSchema,
  ContentStatSchema,
  CustomObjectInstanceSchema,
  DataConnectorExecutionSchema,
  DataConnectorSchema,
  DataConnectorVersionSchema,
  DynamicContentSchema,
  ExternalPageSchema,
  FolderSchema,
  HelpCenterSchema,
  InternalArticleSchema,
  NewsfeedSchema,
  NewsItemSchema,
  RedirectSchema,
  SnippetSchema,
} from "../schemas/content";
import {
  CallSchema,
  ConversationPartSchema,
  ConversationSchema,
  HandlingEventSchema,
  HitlEventSchema,
  SideConversationPartSchema,
  TeamSegmentSchema,
  TranscriptTurnSchema,
} from "../schemas/conversations";
import { TicketPartSchema, TicketSchema } from "../schemas/tickets";
import {
  ActivityLogSchema,
  AdminSchema,
  AudienceSchema,
  AwayStatusReasonSchema,
  BrandSchema,
  ConversationAttributeSchema,
  DataAttributeSchema,
  EmailSettingSchema,
  MacroSchema,
  OfficeHoursExceptionSchema,
  OfficeHoursScheduleSchema,
  RoleSchema,
  SegmentSchema,
  SubscriptionTypeSchema,
  TagSchema,
  TeamMetricSchema,
  TeamSchema,
  TicketStateSchema,
  TicketTypeAttributeSchema,
  TicketTypeSchema,
} from "../schemas/workspace";
import { companyRows } from "./company";
import { setupRows } from "./setup";

export const demo = Demo.define({
  name: "producer-intercom",
  setup: {
    tables: [
      Demo.table({ name: "admins", rowSchema: AdminSchema, version: "readAt" }),
      Demo.table({ name: "teams", rowSchema: TeamSchema, version: "readAt" }),
      Demo.table({ name: "team_metrics", rowSchema: TeamMetricSchema, version: "readAt" }),
      Demo.table({ name: "roles", rowSchema: RoleSchema, version: "readAt" }),
      Demo.table({
        name: "away_status_reasons",
        rowSchema: AwayStatusReasonSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "office_hours_schedules",
        rowSchema: OfficeHoursScheduleSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "office_hours_exceptions",
        rowSchema: OfficeHoursExceptionSchema,
        version: "readAt",
      }),
      Demo.table({ name: "tags", rowSchema: TagSchema, version: "readAt" }),
      Demo.table({ name: "segments", rowSchema: SegmentSchema, version: "readAt" }),
      Demo.table({ name: "data_attributes", rowSchema: DataAttributeSchema, version: "readAt" }),
      Demo.table({
        name: "conversation_attributes",
        rowSchema: ConversationAttributeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "subscription_types",
        rowSchema: SubscriptionTypeSchema,
        version: "readAt",
      }),
      Demo.table({ name: "ticket_types", rowSchema: TicketTypeSchema, version: "readAt" }),
      Demo.table({
        name: "ticket_type_attributes",
        rowSchema: TicketTypeAttributeSchema,
        version: "readAt",
      }),
      Demo.table({ name: "ticket_states", rowSchema: TicketStateSchema, version: "readAt" }),
      Demo.table({ name: "macros", rowSchema: MacroSchema, version: "readAt" }),
      Demo.table({ name: "help_centers", rowSchema: HelpCenterSchema, version: "readAt" }),
      Demo.table({
        name: "help_center_collections",
        rowSchema: CollectionSchema,
        version: "readAt",
      }),
      Demo.table({ name: "help_center_redirects", rowSchema: RedirectSchema, version: "readAt" }),
      Demo.table({ name: "articles", rowSchema: ArticleSchema, version: "readAt" }),
      Demo.table({ name: "article_versions", rowSchema: ArticleVersionSchema, version: "readAt" }),
      Demo.table({
        name: "internal_articles",
        rowSchema: InternalArticleSchema,
        version: "readAt",
      }),
      Demo.table({ name: "folders", rowSchema: FolderSchema, version: "readAt" }),
      Demo.table({ name: "content_snippets", rowSchema: SnippetSchema, version: "readAt" }),
      Demo.table({ name: "dynamic_contents", rowSchema: DynamicContentSchema, version: "readAt" }),
      Demo.table({ name: "news_items", rowSchema: NewsItemSchema, version: "readAt" }),
      Demo.table({ name: "newsfeeds", rowSchema: NewsfeedSchema, version: "readAt" }),
      Demo.table({ name: "audiences", rowSchema: AudienceSchema, version: "readAt" }),
      Demo.table({ name: "brands", rowSchema: BrandSchema, version: "readAt" }),
      Demo.table({ name: "email_settings", rowSchema: EmailSettingSchema, version: "readAt" }),
      Demo.table({ name: "data_connectors", rowSchema: DataConnectorSchema, version: "readAt" }),
      Demo.table({
        name: "data_connector_versions",
        rowSchema: DataConnectorVersionSchema,
        version: "readAt",
      }),
      Demo.table({ name: "external_pages", rowSchema: ExternalPageSchema, version: "readAt" }),
      Demo.table({
        name: "content_import_sources",
        rowSchema: ContentImportSourceSchema,
        version: "readAt",
      }),
      Demo.table({ name: "activity_logs", rowSchema: ActivityLogSchema, version: "created_at" }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({ name: "companies", rowSchema: CompanySchema, version: "updated_at" }),
      Demo.table({ name: "company_notes", rowSchema: CompanyNoteSchema, version: "readAt" }),
      Demo.table({ name: "contacts", rowSchema: ContactSchema, version: "updated_at" }),
      Demo.table({ name: "contact_notes", rowSchema: ContactNoteSchema, version: "readAt" }),
      Demo.table({ name: "contact_segments", rowSchema: ContactSegmentSchema, version: "readAt" }),
      Demo.table({
        name: "contact_activities",
        rowSchema: ContactActivitySchema,
        version: "created_at",
      }),
      Demo.table({ name: "data_events", rowSchema: DataEventSchema, version: "created_at" }),
      Demo.table({ name: "conversations", rowSchema: ConversationSchema, version: "updated_at" }),
      Demo.table({
        name: "conversation_parts",
        rowSchema: ConversationPartSchema,
        version: "updated_at",
      }),
      Demo.table({
        name: "conversation_handling_events",
        rowSchema: HandlingEventSchema,
        version: "timestamp",
      }),
      Demo.table({
        name: "conversation_team_segments",
        rowSchema: TeamSegmentSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "side_conversation_parts",
        rowSchema: SideConversationPartSchema,
        version: "updated_at",
      }),
      Demo.table({
        name: "conversation_hitl_events",
        rowSchema: HitlEventSchema,
        version: "created_at",
      }),
      Demo.table({ name: "calls", rowSchema: CallSchema, version: "updated_at" }),
      Demo.table({
        name: "call_transcript_turns",
        rowSchema: TranscriptTurnSchema,
        version: "call_updated_at",
      }),
      Demo.table({ name: "tickets", rowSchema: TicketSchema, version: "updated_at" }),
      Demo.table({ name: "ticket_parts", rowSchema: TicketPartSchema, version: "updated_at" }),
      Demo.table({ name: "content_stats", rowSchema: ContentStatSchema, version: "created_at" }),
      Demo.table({
        name: "data_connector_executions",
        rowSchema: DataConnectorExecutionSchema,
        version: "created_at",
      }),
      Demo.table({
        name: "custom_object_instances",
        rowSchema: CustomObjectInstanceSchema,
        version: "readAt",
      }),
    ],
    rows: companyRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
