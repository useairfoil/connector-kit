import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, Optional, readAt } from "./shared";

// The list also has `secret` and header values, which can be tokens. They are
// not decoded.
export const WebhookFields = {
  id: field(Schema.String, "Webhook ID."),
  userId: field(Optional(Long), "User who owns it."),
  teamId: field(Optional(Long), "Team or organization that owns it."),
  subscriberUrl: field(Schema.String, "URL Cal.com sends events to."),
  active: field(Schema.Boolean, "Whether it is on."),
  triggers: field(Schema.Array(Schema.String), "Events it sends, such as `BOOKING_CREATED`."),
  payloadTemplate: field(Optional(Schema.String), "Custom body template."),
  version: field(Optional(Schema.String), "Payload version."),
  time: field(Optional(Schema.Finite), "For reminders: how long before the meeting."),
  timeUnit: field(Optional(Schema.String), "Unit of `time`: `DAY`, `HOUR` or `MINUTE`."),
};

export const ApiWebhookSchema = Schema.Struct({
  ...WebhookFields,
  customHeaders: Optional(Schema.Array(Schema.Struct({ name: Schema.String }))),
});

export const WebhookSchema = Schema.Struct({
  ...WebhookFields,
  customHeaderNames: field(Schema.Array(Schema.String), "Names of extra headers it sends."),
  readAt,
})
  .annotate({ description: "Webhooks: where Cal.com sends booking events." })
  .pipe(Iceberg.identifier("id"));

export type Webhook = Schema.Schema.Type<typeof WebhookSchema>;
