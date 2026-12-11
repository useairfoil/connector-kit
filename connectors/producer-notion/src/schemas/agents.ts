import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, snapshotReadAt, Time } from "./shared";

const Actor = Schema.Struct({
  id: field(Schema.String, "User or bot ID in `users`."),
  type: field(Schema.String, "`user` or `bot`."),
});

export const AgentApi = Schema.Struct({
  id: field(Schema.String, "Agent ID."),
  agent_type: field(Schema.String, "`custom_agent`, `autofill_custom_agent` or another kind."),
  name: field(Schema.String, "Name."),
  description: field(Optional(Schema.String), "Description."),
  instructions_page_id: field(Optional(Schema.String), "Page in `pages` with its instructions."),
  icon: field(Optional(Json), "Icon, as JSON."),
  model: field(Optional(Json), "Model setting, as JSON."),
  connections: field(Optional(Json), "Connected tools, as JSON."),
  triggers: field(Optional(Json), "What starts it, as JSON."),
  status: field(Schema.String, "`active`, `disabled` or `deleted`."),
  pause_reason: field(Optional(Schema.String), "Why it is disabled."),
  created_by: field(Optional(Actor), "Who made it."),
  agent_version: field(Optional(Json), "Published version, as JSON."),
  last_run_at: field(Optional(Schema.String), "Last run time, or `hidden`."),
  credit_limit: field(Optional(Json), "Credit limit, a number or `hidden`, as JSON."),
  created_time: field(Optional(Time), "Created."),
  last_edited_time: field(Optional(Time), "Last edited."),
});

export const AgentSchema = Schema.Struct({ ...AgentApi.fields, readAt: snapshotReadAt })
  .annotate({ description: "Custom Agents shared with the connection." })
  .pipe(Iceberg.identifier("id"));

export const AgentSessionSchema = Schema.Struct({
  id: field(Schema.String, "Session ID."),
  agent_id: field(Schema.String, "Agent in `agents`."),
  title: field(Optional(Schema.String), "Title."),
  status: field(Schema.String, "Such as `in_progress`, `completed` or `failed`."),
  created_by: field(Optional(Actor), "Who started it."),
  trigger_type: field(Optional(Schema.String), "What started it."),
  agent_version: field(Optional(Json), "Agent version it ran, as JSON."),
  models: field(Optional(Json), "Models it used, as JSON."),
  required_actions: field(Optional(Json), "Approvals it waits for, as JSON."),
  error: field(Optional(Json), "Error, as JSON."),
  type_labels: field(Optional(Schema.Array(Schema.String)), "Labels."),
  chat_user_emails: field(Optional(Schema.Array(Schema.String)), "Emails of people in the chat."),
  tool_types: field(Optional(Schema.Array(Schema.String)), "Tools it used."),
  tool_call_count: field(Optional(Schema.Int), "Tool calls."),
  credits_used: field(Optional(Schema.Finite), "AI credits used."),
  runs_completed: field(Optional(Schema.Int), "Runs completed."),
  message_count: field(Optional(Schema.Int), "Messages."),
  created_at: field(Time, "Started."),
  updated_at: field(Time, "Last changed."),
})
  .annotate({ description: "Sessions (runs and chats) of the agents in `agents`." })
  .pipe(Iceberg.identifier("id"));

export const AgentSessionEventSchema = Schema.Struct({
  id: field(Schema.String, "Event ID."),
  session_id: field(Schema.String, "Session in `agent_sessions`."),
  sequence: field(Schema.Int, "Order in the session, from 1."),
  type: field(Schema.String, "Such as `user.message`, `agent.message` or `agent.tool_use`."),
  content: field(Optional(Json), "Message text and files, as JSON."),
  created_by: field(Optional(Actor), "Who sent the message."),
  metadata: field(Optional(Json), "Metadata, as JSON."),
  tool_name: field(Optional(Schema.String), "Tool used."),
  tool_use_id: field(Optional(Schema.String), "Tool call this result answers."),
  is_error: field(Optional(Schema.Boolean), "Whether the tool call failed."),
  status: field(Optional(Schema.String), "New session status, for `session.status`."),
  required_actions: field(Optional(Json), "Approvals asked for, as JSON."),
  error: field(Optional(Json), "Error, as JSON."),
  created_at: field(Time, "Time of the event."),
})
  .annotate({ description: "Messages and steps of each agent session." })
  .pipe(Iceberg.identifier("id"));
