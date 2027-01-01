import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, optional, readAt, ReminderSchema } from "./shared";

/** A calendar list entry: the calendar as this user sees it. */
export const CalendarListApiSchema = Schema.Struct({
  id: Schema.String,
  summary: Schema.optional(Schema.String),
  summaryOverride: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  location: Schema.optional(Schema.String),
  timeZone: Schema.optional(Schema.String),
  dataOwner: Schema.optional(Schema.String),
  accessRole: Schema.optional(Schema.String),
  primary: Schema.optional(Schema.Boolean),
  hidden: Schema.optional(Schema.Boolean),
  selected: Schema.optional(Schema.Boolean),
  deleted: Schema.optional(Schema.Boolean),
  colorId: Schema.optional(Schema.String),
  backgroundColor: Schema.optional(Schema.String),
  foregroundColor: Schema.optional(Schema.String),
  defaultReminders: Schema.optional(Schema.Array(ReminderSchema)),
  notificationSettings: Schema.optional(
    Schema.Struct({
      notifications: Schema.optional(Schema.Array(Schema.Struct({ type: Schema.String }))),
    }),
  ),
  conferenceProperties: Schema.optional(
    Schema.Struct({ allowedConferenceSolutionTypes: Schema.optional(Schema.Array(Schema.String)) }),
  ),
  autoAcceptInvitations: Schema.optional(Schema.Boolean),
});
export type CalendarListEntry = Schema.Schema.Type<typeof CalendarListApiSchema>;

const EventLabelSchema = Schema.Struct({
  id: field(Schema.String, "Label ID, used by `events.eventLabelId`."),
  name: optional(Schema.String, "Label name."),
  backgroundColor: field(Schema.String, "Label color, such as #039be5."),
});

/** The fields of `calendars.get` that the list doesn't have. */
export const CalendarDetailApiSchema = Schema.Struct({
  workingHours: Schema.optional(
    Schema.Struct({
      workingHoursEnabled: Schema.optional(Schema.Boolean),
      availableTimes: Schema.optional(
        Schema.Array(
          Schema.Struct({
            dayOfWeek: Schema.String,
            periodStart: Schema.Int,
            periodEnd: Schema.Int,
          }),
        ),
      ),
    }),
  ),
  labelProperties: Schema.optional(
    Schema.Struct({ eventLabels: Schema.optional(Schema.Array(EventLabelSchema)) }),
  ),
});

export const CalendarSchema = Schema.Struct({
  id: field(Schema.String, "Calendar ID. The primary calendar's ID is the account's email."),
  summary: optional(Schema.String, "Calendar name."),
  summaryOverride: optional(Schema.String, "Name the user gave the calendar for themselves."),
  description: optional(Schema.String, "Calendar description."),
  location: optional(Schema.String, "Location of the calendar, as free text."),
  timeZone: optional(Schema.String, "Time zone of the calendar, such as Europe/Berlin."),
  dataOwner: optional(Schema.String, "Email of the owner. Only set for secondary calendars."),
  accessRole: optional(
    Schema.String,
    "The user's access: `freeBusyReader`, `reader`, `writerWithoutPrivateAccess`, `writer` or `owner`.",
  ),
  primary: optional(Schema.Boolean, "Whether this is the user's primary calendar."),
  hidden: optional(Schema.Boolean, "Whether the user hid the calendar from the list."),
  selected: optional(Schema.Boolean, "Whether the calendar shows in the user's Calendar view."),
  colorId: optional(Schema.String, "Color in `colors`, with kind `calendar`."),
  backgroundColor: optional(Schema.String, "Background color, such as #0088aa."),
  foregroundColor: optional(Schema.String, "Text color, such as #ffffff."),
  defaultReminders: optional(
    Schema.Array(ReminderSchema),
    "The user's default reminders for events on this calendar.",
  ),
  notificationTypes: optional(
    Schema.Array(Schema.String),
    "Email notifications the user gets, such as `eventCreation` or `agenda`.",
  ),
  conferenceSolutionTypes: optional(
    Schema.Array(Schema.String),
    "Meeting types allowed on the calendar, such as `hangoutsMeet`.",
  ),
  autoAcceptInvitations: optional(
    Schema.Boolean,
    "Whether the calendar accepts invites on its own. Only for resource calendars, such as rooms.",
  ),
  workingHoursEnabled: optional(
    Schema.Boolean,
    "Whether working hours are on. Only primary calendars of Google Workspace users have them.",
  ),
  workingHours: optional(
    Schema.Array(
      Schema.Struct({
        dayOfWeek: field(Schema.String, "Day, such as `monday`."),
        startMinute: field(Schema.Int, "Start, in minutes from midnight. Inclusive."),
        endMinute: field(Schema.Int, "End, in minutes from midnight. Exclusive."),
      }),
    ),
    "Working periods, in the calendar's time zone.",
  ),
  eventLabels: optional(Schema.Array(EventLabelSchema), "Event labels the owner defined."),
  readAt,
  _af_deleted: field(
    Schema.Boolean,
    "Whether the calendar left the user's list: deleted, unsubscribed, or no longer shared.",
  ),
})
  .annotate({ description: "Calendars in the user's calendar list, with their details." })
  .pipe(Iceberg.identifier("id"));

export type Calendar = Schema.Schema.Type<typeof CalendarSchema>;
