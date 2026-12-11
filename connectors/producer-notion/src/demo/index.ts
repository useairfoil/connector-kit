import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { AgentSchema, AgentSessionEventSchema, AgentSessionSchema } from "../schemas/agents";
import { BlockSchema, CommentSchema } from "../schemas/content";
import { DatabaseSchema, DataSourceSchema, TemplateSchema, ViewSchema } from "../schemas/databases";
import { PageMarkdownSchema, PageSchema } from "../schemas/pages";
import { CustomEmojiSchema, UserSchema } from "../schemas/workspace";
import { setupRows } from "./setup";
import { teamRows } from "./team";

export const demo = Demo.define({
  name: "producer-notion",
  setup: {
    tables: [
      Demo.table({ name: "users", rowSchema: UserSchema, version: "readAt" }),
      Demo.table({ name: "custom_emojis", rowSchema: CustomEmojiSchema, version: "readAt" }),
      Demo.table({ name: "agents", rowSchema: AgentSchema, version: "readAt" }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({ name: "databases", rowSchema: DatabaseSchema, version: "readAt" }),
      Demo.table({ name: "data_sources", rowSchema: DataSourceSchema, version: "readAt" }),
      Demo.table({ name: "views", rowSchema: ViewSchema, version: "readAt" }),
      Demo.table({ name: "data_source_templates", rowSchema: TemplateSchema, version: "readAt" }),
      Demo.table({ name: "pages", rowSchema: PageSchema, version: "readAt" }),
      Demo.table({ name: "blocks", rowSchema: BlockSchema, version: "readAt" }),
      Demo.table({ name: "comments", rowSchema: CommentSchema, version: "readAt" }),
      Demo.table({ name: "page_markdown", rowSchema: PageMarkdownSchema, version: "readAt" }),
      Demo.table({ name: "agent_sessions", rowSchema: AgentSessionSchema, version: "updated_at" }),
      Demo.table({
        name: "agent_session_events",
        rowSchema: AgentSessionEventSchema,
        version: "created_at",
      }),
    ],
    rows: teamRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
