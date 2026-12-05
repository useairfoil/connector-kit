import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { EpochSeconds, field, Long, Optional, readTime } from "./shared";

const bookingUid = field(Schema.String, "Booking in `bookings`.");

export const BookingReferenceFields = {
  id: field(Long, "Reference ID."),
  type: field(Schema.String, "App, such as `google_calendar` or `daily_video`."),
  eventUid: field(Schema.String, "ID of the event or meeting in that app."),
  destinationCalendarId: field(Optional(Schema.String), "Calendar the event was added to."),
};

export const BookingReferenceSchema = Schema.Struct({
  ...BookingReferenceFields,
  bookingUid,
  readAt: readTime,
})
  .annotate({
    description: "Booking references: the calendar events and meetings a booking made.",
  })
  .pipe(Iceberg.identifier("id"));

export const VideoSessionFields = {
  id: field(Schema.String, "Session ID."),
  room: field(Schema.String, "Cal Video room."),
  startTime: field(EpochSeconds, "Time the first person joined."),
  duration: field(Schema.Finite, "Length in seconds."),
  ongoing: field(Schema.Boolean, "Whether it hasn't ended yet."),
  maxParticipants: field(Schema.Finite, "Most people in the room at once."),
  participants: field(
    Schema.Array(
      Schema.Struct({
        userId: field(Optional(Schema.String), "Cal.com user ID, for signed-in people."),
        userName: field(Optional(Schema.String), "Name they joined with."),
        joinTime: field(EpochSeconds, "Time they joined."),
        duration: field(Schema.Finite, "Seconds they stayed."),
      }),
    ),
    "Who joined, and for how long.",
  ),
};

export const VideoSessionSchema = Schema.Struct({
  ...VideoSessionFields,
  bookingUid,
  readAt: readTime,
})
  .annotate({
    description: "Video sessions: who joined a Cal Video meeting, and when.",
  })
  .pipe(Iceberg.identifier("id"));

// The download link lasts an hour and the share token opens the recording, so
// neither is decoded.
export const VideoRecordingFields = {
  id: field(Schema.String, "Recording ID."),
  roomName: field(Schema.String, "Cal Video room."),
  startTs: field(EpochSeconds, "Time the recording started."),
  status: field(Schema.String, "Status, such as `completed`."),
  duration: field(Schema.Finite, "Length in seconds."),
  maxParticipants: field(Optional(Schema.Finite), "Most people in the room at once."),
  error: field(Optional(Schema.String), "Why the recording failed, if it did."),
};

export const VideoRecordingSchema = Schema.Struct({
  ...VideoRecordingFields,
  bookingUid,
  readAt: readTime,
})
  .annotate({ description: "Video recordings of Cal Video meetings." })
  .pipe(Iceberg.identifier("id"));

export type BookingReference = Schema.Schema.Type<typeof BookingReferenceSchema>;
export type VideoSession = Schema.Schema.Type<typeof VideoSessionSchema>;
export type VideoRecording = Schema.Schema.Type<typeof VideoRecordingSchema>;
