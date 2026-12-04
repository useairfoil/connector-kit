import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, readAt } from "./shared";

const OrganizerSchema = Schema.Struct({
  email: field(Schema.String, "Email, without `mailto:`. Other URIs are kept as is."),
  name: field(Schema.optional(Schema.String), "Display name, from CN."),
});

const AttendeeSchema = Schema.Struct({
  email: field(Schema.String, "Email, without `mailto:`. Other URIs are kept as is."),
  name: field(Schema.optional(Schema.String), "Display name, from CN."),
  role: field(Schema.optional(Schema.String), "ROLE, such as REQ-PARTICIPANT or CHAIR."),
  status: field(
    Schema.optional(Schema.String),
    "PARTSTAT, such as ACCEPTED, DECLINED, TENTATIVE or NEEDS-ACTION.",
  ),
  type: field(Schema.optional(Schema.String), "CUTYPE, such as INDIVIDUAL, GROUP or ROOM."),
  rsvp: field(Schema.optional(Schema.Boolean), "Whether a reply was asked for, from RSVP."),
});

export const EventSchema = Schema.Struct({
  id: field(
    Schema.String,
    "Calendar ID and UID, joined by `:`. An override of one instance adds its RECURRENCE-ID as ISO time.",
  ),
  calendarId: field(Schema.String, "ID of the calendar in `calendars`."),
  uid: field(Schema.String, "UID of the event. Overrides share the UID of their recurring event."),
  recurrenceId: field(
    Schema.optional(Schema.Date),
    "RECURRENCE-ID: the original start of the instance this row overrides.",
  ),
  summary: field(Schema.optional(Schema.String), "Title, from SUMMARY."),
  description: field(Schema.optional(Schema.String), "Notes, from DESCRIPTION."),
  location: field(Schema.optional(Schema.String), "Location, from LOCATION."),
  url: field(Schema.optional(Schema.String), "Link, from URL."),
  status: field(
    Schema.optional(Schema.String),
    "STATUS, such as CONFIRMED, TENTATIVE or CANCELLED.",
  ),
  transparency: field(
    Schema.optional(Schema.String),
    "TRANSP: OPAQUE shows as busy, TRANSPARENT as free.",
  ),
  classification: field(
    Schema.optional(Schema.String),
    "CLASS, such as PUBLIC, PRIVATE or CONFIDENTIAL.",
  ),
  start: field(Schema.Date, "Start time. All-day events start at midnight UTC."),
  end: field(
    Schema.Date,
    "End time, exclusive. From DTEND, else start plus DURATION. All-day events end at midnight UTC.",
  ),
  allDay: field(Schema.Boolean, "Whether the event has dates without times."),
  timeZone: field(Schema.optional(Schema.String), "TZID of DTSTART. Empty when DTSTART has none."),
  recurrenceRule: field(
    Schema.optional(Schema.String),
    "RRULE as written in the feed, such as FREQ=WEEKLY;BYDAY=MO.",
  ),
  recurrenceDates: field(Schema.Array(Schema.Date), "Extra instances, from RDATE."),
  exceptionDates: field(Schema.Array(Schema.Date), "Skipped instances, from EXDATE."),
  organizer: field(Schema.optional(OrganizerSchema), "Organizer, from ORGANIZER."),
  attendees: field(Schema.Array(AttendeeSchema), "Attendees, from ATTENDEE."),
  categories: field(Schema.Array(Schema.String), "Tags, from CATEGORIES."),
  sequence: field(
    Schema.optional(Schema.BigInt),
    "SEQUENCE. The organizer raises it on big changes, such as a new time.",
  ),
  createdAt: field(Schema.optional(Schema.Date), "Time the event was created, from CREATED."),
  lastModifiedAt: field(
    Schema.optional(Schema.Date),
    "Time the event last changed, from LAST-MODIFIED. Not every feed has it.",
  ),
  readAt,
})
  .annotate({
    description:
      "Events (VEVENT) of each calendar. An event whose readAt is older than its calendar's readAt has left the feed.",
  })
  .pipe(Iceberg.identifier("id"));

export type Event = Schema.Schema.Type<typeof EventSchema>;
