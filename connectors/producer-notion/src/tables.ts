import type { Schema } from "effect";

import { AgentSchema, AgentSessionEventSchema, AgentSessionSchema } from "./schemas/agents";
import { BlockSchema, CommentSchema } from "./schemas/content";
import { DatabaseSchema, DataSourceSchema, TemplateSchema, ViewSchema } from "./schemas/databases";
import { PageMarkdownSchema, PageSchema } from "./schemas/pages";
import { CustomEmojiSchema, UserSchema } from "./schemas/workspace";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  pages: PageSchema,
  blocks: BlockSchema,
  comments: CommentSchema,
  page_markdown: PageMarkdownSchema,
  data_sources: DataSourceSchema,
  databases: DatabaseSchema,
  data_source_templates: TemplateSchema,
  views: ViewSchema,
  users: UserSchema,
  custom_emojis: CustomEmojiSchema,
  agents: AgentSchema,
  agent_sessions: AgentSessionSchema,
  agent_session_events: AgentSessionEventSchema,
};
