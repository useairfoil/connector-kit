import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

export const EventFields = {
  uuid: field(Schema.String, "Cal Event UUID."),
  slug: field(Schema.String, "Slug of the public page."),
  title: field(Schema.String, "Title."),
  description: field(Optional(Schema.String), "Description."),
  status: field(Schema.String, "Status: `draft`, `published` or `cancelled`."),
  kind: field(Schema.String, "`single`, or `series` for an event with several sessions."),
  category: field(Schema.String, "Category, such as `meetup` or `conference`."),
  visibility: field(Schema.String, "`PUBLIC` or `UNLISTED`."),
  hidden: field(Schema.Boolean, "Whether the event is hidden."),
  startTime: field(Timestamp, "Start time. A series starts with its first session."),
  endTime: field(Timestamp, "End time. A series ends with its last session."),
  timeZone: field(Schema.String, "Time zone of the event."),
  publishedAt: field(Optional(Timestamp), "Time the event was published."),
  cancelledAt: field(Optional(Timestamp), "Time the event was cancelled."),
  cancellationReason: field(Optional(Schema.String), "Why the event was cancelled."),
  locations: field(Json, "Where the event happens, as JSON."),
  registrationFields: field(Json, "Questions on the registration form, as JSON."),
  hosts: field(
    Schema.Array(
      Schema.Struct({
        userId: field(Long, "User ID of the host."),
        name: field(Schema.String, "Name of the host."),
        username: field(Schema.String, "Cal.com username of the host."),
      }),
    ),
    "Hosts, creator first.",
  ),
  capacity: field(Optional(Schema.Int), "Most guests the event takes. Null is no limit."),
  confirmedCount: field(Schema.optional(Schema.Int), "Confirmed guests."),
  requiresApproval: field(Schema.Boolean, "Whether a host approves each guest."),
  waitlistEnabled: field(Schema.Boolean, "Whether guests can join a waitlist when full."),
  registrationOpensAt: field(Optional(Timestamp), "Time registration opens."),
  registrationClosesAt: field(Optional(Timestamp), "Time registration closes."),
  price: field(Optional(Schema.Finite), "Price in the smallest currency unit. Null is free."),
  currency: field(Optional(Schema.String), "Currency of the price."),
  coverImageUrl: field(Optional(Schema.String), "Link to the cover image."),
  userId: field(Optional(Long), "User who owns a personal event."),
  teamId: field(Optional(Long), "Team that owns a team event."),
};

export const EventSchema = Schema.Struct({ ...EventFields, readAt })
  .annotate({
    description:
      "Cal Events: ticketed events the API key's user hosts or co-hosts, and every event of their teams.",
  })
  .pipe(Iceberg.identifier("uuid"));

export const EventRegistrationFields = {
  registrationId: field(Schema.String, "Registration ID."),
  name: field(Schema.String, "Name of the guest."),
  email: field(Schema.String, "Email of the guest."),
  phoneNumber: field(Optional(Schema.String), "Phone number of the guest."),
  status: field(
    Schema.String,
    "Status, such as `CONFIRMED`, `WAITLISTED`, `PENDING_APPROVAL`, `DECLINED` or `CANCELLED`.",
  ),
  rsvpResponse: field(Schema.String, "RSVP: `YES`, `NO` or `MAYBE`."),
  responses: field(Schema.optionalKey(Json), "Answers to the registration form, as JSON."),
  locationId: field(Optional(Schema.String), "Location the guest registered for."),
  payment: field(Schema.optionalKey(Json), "Payment of the guest, as JSON."),
  noShow: field(Schema.Boolean, "Whether a host marked the guest as a no-show."),
  checkedInAt: field(Optional(Timestamp), "Time the guest checked in."),
  checkedInByUserId: field(Optional(Long), "Host who checked the guest in."),
  decidedAt: field(Optional(Timestamp), "Time a host approved or declined the guest."),
  createdAt: field(Timestamp, "Time the guest registered."),
};

export const EventRegistrationSchema = Schema.Struct({
  ...EventRegistrationFields,
  eventUuid: field(Schema.String, "Cal Event in `events`."),
  readAt,
})
  .annotate({
    description: "Cal Event guests, in every status.",
  })
  .pipe(Iceberg.identifier("registrationId"));

export type Event = Schema.Schema.Type<typeof EventSchema>;
export type EventRegistration = Schema.Schema.Type<typeof EventRegistrationSchema>;
