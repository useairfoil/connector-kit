import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, IsoDate, Json, Long, maybe } from "./shared";

// From the Agent Analytics export docs. Our test project has no sessions.
export const AgentSessionFields = {
  id: field(Schema.String, "Session ID."),
  user_id: maybe(Schema.String, "User ID."),
  agent_name: maybe(Schema.String, "Agent name."),
  start_time: field(IsoDate, "When it started."),
  end_time: maybe(IsoDate, "When it ended."),
  duration_ms: maybe(Long, "Length, in milliseconds."),
  num_traces: maybe(Long, "Traces."),
  num_errors: maybe(Long, "Errors."),
  models_used: field(Schema.Array(Schema.String), "Models used."),
  total_input_tokens: maybe(Long, "Input tokens."),
  total_output_tokens: maybe(Long, "Output tokens."),
  total_cost_usd: maybe(Schema.Finite, "Cost, in US dollars."),
  status: field(Schema.String, "Status, such as `closed` or `enriched`."),
  enrichment_status: maybe(Schema.String, "Enrichment status."),
  last_message: maybe(Schema.String, "Last message."),
  metadata: maybe(Json, "Metadata, as JSON."),
};

const humanReview = maybe(Json, "Review comments and tags, as JSON.");

export const AgentSessionPageSchema = Schema.Struct({
  sessions: Schema.Array(
    Schema.Struct({ session: Schema.Struct(AgentSessionFields), human_review: humanReview }),
  ),
  next_page_token: Schema.optional(Schema.String),
});

export const AgentSessionSchema = Schema.Struct({
  ...AgentSessionFields,
  human_review: humanReview,
  readAt: field(
    Schema.Date,
    "Time the connector read the row. Sessions change after they close and have no update time, so it is the version.",
  ),
})
  .annotate({
    description:
      "AI agent sessions from Agent Analytics. Each day the connector reads the last 13 days again.",
  })
  .pipe(Iceberg.identifier("id"));

export type AgentSession = Schema.Schema.Type<typeof AgentSessionSchema>;
