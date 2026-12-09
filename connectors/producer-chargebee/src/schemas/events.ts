import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, UnixTime } from "./shared";

export const EventFields = {
  id: field(Schema.String, "Unique identifier of an event."),
  occurred_at: field(UnixTime, "Timestamp indicating when this event had occurred."),
  source: field(Schema.String, "Indicates the origin of the operation that triggered the event."),
  user: field(Optional(Schema.String), 'The "user" that triggered the event.'),
  event_type: field(Optional(Schema.String), "The type of event provided by Chargebee."),
  site_id: field(
    Optional(Schema.String),
    "Unique identifier of the Chargebee site where this event was created.",
  ),
  api_version: field(
    Optional(Schema.String),
    "The Chargebee API version used to render this event content.",
  ),
  content: field(Json, "The JSON data associated with this event."),
  origin_user: field(
    Optional(Schema.String),
    "The email address of the user, if captured, in the API operation that triggered the event.",
  ),
  webhooks: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Unique identifier of a webhook."),
          webhook_status: field(
            Schema.String,
            "When the event resource is retrieved via API: Represents the status of the webhook call made to this webhook.",
          ),
        }),
      ),
    ),
    "Array of webhook call statuses: one for each of the webhooks configured for the site.",
  ),
};

export const EventSchema = Schema.Struct(EventFields)
  .annotate({
    description: "Events for changes on the site, with the record as it was at that time.",
  })
  .pipe(Iceberg.identifier("id"));
