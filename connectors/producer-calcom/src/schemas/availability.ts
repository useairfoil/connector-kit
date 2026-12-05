import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, Optional, readAt, Timestamp } from "./shared";

export const ScheduleFields = {
  id: field(Long, "Schedule ID."),
  ownerId: field(Long, "User who owns the schedule."),
  name: field(Schema.String, "Schedule name."),
  timeZone: field(Schema.String, "Time zone of the times below."),
  isDefault: field(Schema.Boolean, "Whether it is the owner's default schedule."),
  availability: field(
    Schema.Array(
      Schema.Struct({
        days: field(Schema.Array(Schema.String), "Weekdays, such as `Monday`."),
        startTime: field(Schema.String, "Start, as `HH:mm`."),
        endTime: field(Schema.String, "End, as `HH:mm`."),
      }),
    ),
    "Weekly working hours.",
  ),
  overrides: field(
    Schema.Array(
      Schema.Struct({
        date: field(Schema.String, "Day, as `YYYY-MM-DD`."),
        startTime: field(Schema.String, "Start, as `HH:mm`."),
        endTime: field(Schema.String, "End, as `HH:mm`."),
      }),
    ),
    "Hours for single days that replace the weekly hours.",
  ),
};

export const ScheduleSchema = Schema.Struct({ ...ScheduleFields, readAt })
  .annotate({ description: "Schedules: working hours used for availability." })
  .pipe(Iceberg.identifier("id"));

export const OutOfOfficeFields = {
  id: field(Long, "Out of office entry ID."),
  uuid: field(Schema.String, "Out of office entry UUID."),
  userId: field(Long, "User who is away."),
  toUserId: field(Optional(Long), "User who takes their bookings, if any."),
  start: field(Timestamp, "Start time."),
  end: field(Timestamp, "End time."),
  notes: field(Optional(Schema.String), "Notes."),
  reason: field(
    Optional(Schema.String),
    "Reason, such as `vacation`, `travel`, `sick` or `public_holiday`.",
  ),
};

export const OutOfOfficeSchema = Schema.Struct({ ...OutOfOfficeFields, readAt })
  .annotate({ description: "Out of office entries: time off, and who covers." })
  .pipe(Iceberg.identifier("id"));

export type Schedule = Schema.Schema.Type<typeof ScheduleSchema>;
export type OutOfOffice = Schema.Schema.Type<typeof OutOfOfficeSchema>;
