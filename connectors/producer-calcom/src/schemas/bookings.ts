import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, Timestamp } from "./shared";

const HostSchema = Schema.Struct({
  id: field(Long, "User ID of the host."),
  name: field(Schema.String, "Name of the host."),
  email: field(Schema.String, "Email of the host."),
  username: field(Schema.String, "Cal.com username of the host."),
  timeZone: field(Schema.String, "Time zone of the host."),
});

const AttendeeSchema = Schema.Struct({
  name: field(Schema.String, "Name the guest gave."),
  email: field(Schema.String, "Email of the guest."),
  timeZone: field(Schema.String, "Time zone of the guest."),
  language: field(Optional(Schema.String), "Language of the guest, such as `en`."),
  absent: field(Schema.Boolean, "Whether the guest was marked as a no-show."),
  phoneNumber: field(Optional(Schema.String), "Phone number of the guest."),
  seatUid: field(Optional(Schema.String), "Seat of the guest, on seated bookings."),
});

/** Fields shared by normal, recurring and seated bookings. */
export const BookingFields = {
  uid: field(Schema.String, "Booking UID, used in links and by the API."),
  id: field(Long, "Numeric booking ID."),
  title: field(Schema.String, "Booking title."),
  description: field(Optional(Schema.String), "Notes the guest added."),
  status: field(
    Schema.String,
    "Booking status, such as `accepted`, `pending`, `cancelled`, `rejected` or `awaiting_host`.",
  ),
  start: field(Timestamp, "Start time."),
  end: field(Timestamp, "End time."),
  duration: field(Schema.Int, "Length in minutes."),
  eventType: field(
    Schema.Struct({
      id: field(Long, "ID of the event type in `event_types`."),
      slug: field(Schema.String, "Slug of the event type."),
    }),
    "Event type that was booked.",
  ),
  eventUuid: field(Optional(Schema.String), "UUID of the Cal Event in `events`, if any."),
  location: field(Schema.String, "Where the meeting happens, such as a video link or address."),
  absentHost: field(Schema.Boolean, "Whether the host was marked as a no-show."),
  hosts: field(Schema.Array(HostSchema), "Hosts of the booking."),
  attendees: field(Schema.Array(AttendeeSchema), "Guests who booked or were added."),
  guests: field(Schema.optional(Schema.Array(Schema.String)), "Emails of extra guests."),
  cancellationReason: field(Optional(Schema.String), "Why the booking was cancelled."),
  cancelledByEmail: field(Optional(Schema.String), "Email of who cancelled."),
  reschedulingReason: field(Optional(Schema.String), "Why the booking was rescheduled."),
  rescheduledByEmail: field(Optional(Schema.String), "Email of who rescheduled."),
  rescheduledFromUid: field(Optional(Schema.String), "UID of the booking this one replaced."),
  rescheduledToUid: field(Optional(Schema.String), "UID of the booking that replaced this one."),
  recurringBookingUid: field(
    Optional(Schema.String),
    "Shared UID of all bookings of one recurring series.",
  ),
  icsUid: field(Optional(Schema.String), "UID of the calendar invite."),
  rating: field(Optional(Schema.Finite), "Rating the guest gave after the meeting."),
  bookingFieldsResponses: field(
    Schema.optionalKey(Json),
    "Answers to the booking form, by field slug, as JSON. Seated bookings keep them on each seat.",
  ),
  metadata: field(Schema.optionalKey(Json), "Metadata, as JSON."),
  createdAt: field(Timestamp, "Time the booking was made."),
  updatedAt: field(Optional(Timestamp), "Time the booking last changed."),
};

export const BookingSchema = Schema.Struct({
  ...BookingFields,
  version: field(Schema.Date, "`updatedAt`, or `createdAt` if the API gives no `updatedAt`."),
})
  .annotate({
    description: "Bookings: meetings guests booked with the user or organization.",
  })
  .pipe(Iceberg.identifier("uid"));

export type Booking = Schema.Schema.Type<typeof BookingSchema>;
