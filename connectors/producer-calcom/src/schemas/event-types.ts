import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

const HostSchema = Schema.Struct({
  userId: field(Long, "User ID of the host."),
  name: field(Schema.String, "Name of the host."),
  username: field(Schema.String, "Cal.com username of the host."),
  mandatory: field(Schema.optional(Schema.Boolean), "Round robin: whether the host must attend."),
  priority: field(
    Schema.optional(Schema.String),
    "Round robin priority, such as `low`, `medium` or `high`.",
  ),
  weight: field(Schema.optional(Schema.Finite), "Round robin weight."),
});

/** Personal and team event types share these fields. */
export const EventTypeFields = {
  id: field(Long, "Event type ID."),
  title: field(Schema.String, "Title shown on the booking page."),
  slug: field(Schema.String, "Slug in the booking link."),
  description: field(Schema.String, "Description shown on the booking page."),
  lengthInMinutes: field(Schema.Int, "Default meeting length in minutes."),
  lengthInMinutesOptions: field(
    Schema.optional(Schema.Array(Schema.Int)),
    "Lengths the guest can pick from, in minutes.",
  ),
  hidden: field(Schema.Boolean, "Whether the event type is hidden from the profile page."),
  price: field(Schema.Finite, "Price in the smallest currency unit. 0 is free."),
  currency: field(Schema.String, "Currency of the price."),
  locations: field(Json, "Where meetings happen, as JSON."),
  bookingFields: field(Json, "Questions on the booking form, as JSON."),
  recurrence: field(Json, "Recurring meeting settings, as JSON. Null if not recurring."),
  metadata: field(Json, "Metadata, as JSON."),
  scheduleId: field(Optional(Long), "Schedule in `schedules` it uses. Null uses the default."),
  ownerId: field(Optional(Long), "User who owns a personal event type."),
  teamId: field(Optional(Long), "Team that owns a team event type."),
  schedulingType: field(
    Optional(Schema.String),
    "How team hosts are picked: `roundRobin`, `collective` or `managed`.",
  ),
  hosts: field(Schema.optional(Schema.Array(HostSchema)), "Hosts of a team event type."),
  bookingUrl: field(Optional(Schema.String), "Link to the booking page."),
  seatsPerTimeSlot: field(Optional(Schema.Int), "Seats per slot, for seated events."),
  minimumBookingNotice: field(Schema.optional(Schema.Int), "Minutes of notice needed to book."),
  beforeEventBuffer: field(Schema.optional(Schema.Int), "Free minutes kept before a meeting."),
  afterEventBuffer: field(Schema.optional(Schema.Int), "Free minutes kept after a meeting."),
  slotInterval: field(Optional(Schema.Int), "Minutes between slot start times."),
  isInstantEvent: field(Schema.Boolean, "Whether guests can start an instant meeting."),
};

export const EventTypeSchema = Schema.Struct({ ...EventTypeFields, readAt })
  .annotate({ description: "Event types: booking links, personal and team." })
  .pipe(Iceberg.identifier("id"));

export const EventTypeHistoryFields = {
  id: field(Schema.String, "Change ID."),
  action: field(
    Schema.String,
    "`EVENT_TYPE_CREATED`, `EVENT_TYPE_MODIFIED` or `EVENT_TYPE_DELETED`.",
  ),
  type: field(Schema.String, "Kind of change, such as `RECORD_MODIFIED`."),
  timestamp: field(Timestamp, "Time of the change."),
  source: field(Schema.String, "Where the change was made, such as `WEBAPP` or `API`."),
  actor: field(
    Schema.Struct({
      type: field(Schema.String, "`USER`, `GUEST`, `ATTENDEE`, `SYSTEM` or `APP`."),
      displayName: field(Optional(Schema.String), "Name of who made the change."),
      displayEmail: field(Optional(Schema.String), "Email of who made the change."),
    }),
    "Who made the change.",
  ),
  impersonatedBy: field(Schema.optionalKey(Json), "The user acting as the actor, if any, as JSON."),
  actionDisplayTitle: field(Schema.String, "Summary, such as `Ada modified the event type`."),
  displayFields: field(Json, "Changed fields with old and new values, as JSON."),
  displayJson: field(Json, "The full change, as JSON."),
  hasError: field(Schema.optional(Schema.Boolean), "Whether Cal.com couldn't read the change."),
};

export const EventTypeHistorySchema = Schema.Struct({
  ...EventTypeHistoryFields,
  eventTypeId: field(Long, "Event type in `event_types`."),
  readAt,
})
  .annotate({
    description: "Event type history: who changed an event type, and what.",
  })
  .pipe(Iceberg.identifier("id"));

export type EventType = Schema.Schema.Type<typeof EventTypeSchema>;
export type EventTypeHistory = Schema.Schema.Type<typeof EventTypeHistorySchema>;
