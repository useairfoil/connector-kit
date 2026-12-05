import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

export const WorkflowFields = {
  id: field(Long, "Workflow ID."),
  name: field(Schema.String, "Workflow name."),
  type: field(Schema.String, "Workflow type, such as `event-type`."),
  userId: field(Optional(Long), "User who owns a personal workflow."),
  teamId: field(Optional(Long), "Team that owns a team workflow."),
  activation: field(Json, "Which event types it runs on, as JSON."),
  trigger: field(Json, "When it runs, such as before a meeting starts, as JSON."),
  steps: field(Json, "What it does, such as send an email or SMS, as JSON."),
  createdAt: field(Optional(Timestamp), "Time the workflow was created."),
  updatedAt: field(Optional(Timestamp), "Time the workflow last changed."),
};

export const WorkflowSchema = Schema.Struct({ ...WorkflowFields, readAt })
  .annotate({
    description: "Workflows: reminders and follow-ups sent around bookings.",
  })
  .pipe(Iceberg.identifier("id"));

export type Workflow = Schema.Schema.Type<typeof WorkflowSchema>;
