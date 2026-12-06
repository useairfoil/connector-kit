import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, optional, ReminderSchema, StringMap } from "./shared";

const PersonSchema = Schema.Struct({
  email: optional(Schema.String, "Email."),
  displayName: optional(Schema.String, "Name."),
  self: optional(Schema.Boolean, "Whether this is the calendar the row was read from."),
});

const AttendeeSchema = Schema.Struct({
  email: optional(Schema.String, "Email."),
  displayName: optional(Schema.String, "Name."),
  organizer: optional(Schema.Boolean, "Whether the attendee is the organizer."),
  self: optional(Schema.Boolean, "Whether this is the calendar the row was read from."),
  resource: optional(Schema.Boolean, "Whether the attendee is a resource, such as a room."),
  optional: optional(Schema.Boolean, "Whether attending is optional."),
  responseStatus: optional(
    Schema.String,
    "Answer: `needsAction`, `declined`, `tentative` or `accepted`.",
  ),
  comment: optional(Schema.String, "The attendee's comment on their answer."),
  additionalGuests: optional(Schema.Int, "Number of extra guests the attendee brings."),
});

const RemindersSchema = Schema.Struct({
  useDefault: optional(Schema.Boolean, "Whether the calendar's default reminders apply."),
  overrides: optional(Schema.Array(ReminderSchema), "Reminders used instead."),
});

const SourceSchema = Schema.Struct({
  url: optional(Schema.String, "Link."),
  title: optional(Schema.String, "Title."),
});

const AttachmentSchema = Schema.Struct({
  fileUrl: optional(Schema.String, "Link to the file."),
  title: optional(Schema.String, "Title."),
  mimeType: optional(Schema.String, "MIME type."),
  fileId: optional(Schema.String, "Google Drive file ID."),
});

const WorkingLocationSchema = Schema.Struct({
  type: optional(Schema.String, "`homeOffice`, `officeLocation` or `customLocation`."),
  customLocation: optional(
    Schema.Struct({ label: optional(Schema.String, "Name of the place.") }),
    "Another place.",
  ),
  officeLocation: optional(
    Schema.Struct({
      buildingId: optional(Schema.String, "Building ID."),
      floorId: optional(Schema.String, "Floor ID."),
      floorSectionId: optional(Schema.String, "Floor section ID."),
      deskId: optional(Schema.String, "Desk ID."),
      label: optional(Schema.String, "Name of the office."),
    }),
    "Office.",
  ),
});

const autoDeclineFields = {
  autoDeclineMode: optional(
    Schema.String,
    "Which invites are declined: `declineNone`, `declineAllConflictingInvitations` or `declineOnlyNewConflictingInvitations`.",
  ),
  declineMessage: optional(Schema.String, "Message sent with declines."),
};

const OutOfOfficeSchema = Schema.Struct(autoDeclineFields);

const FocusTimeSchema = Schema.Struct({
  ...autoDeclineFields,
  chatStatus: optional(Schema.String, "Chat status: `available` or `doNotDisturb`."),
});

const BirthdaySchema = Schema.Struct({
  contact: optional(Schema.String, "People API contact, such as people/c12345."),
  type: optional(Schema.String, "`birthday`, `anniversary`, `custom`, `other` or `self`."),
  customTypeName: optional(Schema.String, "Name of a `custom` type."),
});

const EventTimeApiSchema = Schema.Struct({
  date: Schema.optional(Schema.String),
  dateTime: Schema.optional(Schema.DateFromString),
  timeZone: Schema.optional(Schema.String),
});
export type EventTime = Schema.Schema.Type<typeof EventTimeApiSchema>;

/** An event as Google sends it. Cancelled events may have only `id`. */
export const EventApiSchema = Schema.Struct({
  id: Schema.String,
  iCalUID: Schema.optional(Schema.String),
  status: Schema.optional(Schema.String),
  eventType: Schema.optional(Schema.String),
  htmlLink: Schema.optional(Schema.String),
  summary: Schema.optional(Schema.String),
  description: Schema.optional(Schema.String),
  location: Schema.optional(Schema.String),
  colorId: Schema.optional(Schema.String),
  eventLabelId: Schema.optional(Schema.String),
  creator: Schema.optional(PersonSchema),
  organizer: Schema.optional(PersonSchema),
  start: Schema.optional(EventTimeApiSchema),
  end: Schema.optional(EventTimeApiSchema),
  endTimeUnspecified: Schema.optional(Schema.Boolean),
  recurrence: Schema.optional(Schema.Array(Schema.String)),
  recurringEventId: Schema.optional(Schema.String),
  originalStartTime: Schema.optional(EventTimeApiSchema),
  transparency: Schema.optional(Schema.String),
  visibility: Schema.optional(Schema.String),
  sequence: Schema.optional(Long),
  attendees: Schema.optional(Schema.Array(AttendeeSchema)),
  attendeesOmitted: Schema.optional(Schema.Boolean),
  extendedProperties: Schema.optional(
    Schema.Struct({
      private: Schema.optional(StringMap),
      shared: Schema.optional(StringMap),
    }),
  ),
  hangoutLink: Schema.optional(Schema.String),
  conferenceData: Schema.optional(
    Schema.Struct({
      conferenceId: Schema.optional(Schema.String),
      conferenceSolution: Schema.optional(
        Schema.Struct({
          key: Schema.optional(Schema.Struct({ type: Schema.optional(Schema.String) })),
          name: Schema.optional(Schema.String),
        }),
      ),
      entryPoints: Schema.optional(
        Schema.Array(
          Schema.Struct({
            entryPointType: Schema.optional(Schema.String),
            uri: Schema.optional(Schema.String),
            label: Schema.optional(Schema.String),
            meetingCode: Schema.optional(Schema.String),
            pin: Schema.optional(Schema.String),
            accessCode: Schema.optional(Schema.String),
            passcode: Schema.optional(Schema.String),
            password: Schema.optional(Schema.String),
            regionCode: Schema.optional(Schema.String),
            entryPointFeatures: Schema.optional(Schema.Array(Schema.String)),
          }),
        ),
      ),
      notes: Schema.optional(Schema.String),
    }),
  ),
  guestsCanInviteOthers: Schema.optional(Schema.Boolean),
  guestsCanModify: Schema.optional(Schema.Boolean),
  guestsCanSeeOtherGuests: Schema.optional(Schema.Boolean),
  privateCopy: Schema.optional(Schema.Boolean),
  locked: Schema.optional(Schema.Boolean),
  reminders: Schema.optional(RemindersSchema),
  source: Schema.optional(SourceSchema),
  attachments: Schema.optional(Schema.Array(AttachmentSchema)),
  workingLocationProperties: Schema.optional(WorkingLocationSchema),
  outOfOfficeProperties: Schema.optional(OutOfOfficeSchema),
  focusTimeProperties: Schema.optional(FocusTimeSchema),
  birthdayProperties: Schema.optional(BirthdaySchema),
  created: Schema.optional(Schema.DateFromString),
  updated: Schema.optional(Schema.DateFromString),
});
export type ApiEvent = Schema.Schema.Type<typeof EventApiSchema>;

const rowFields = {
  id: field(Schema.String, "Calendar ID and event ID, joined by `:`."),
  calendarId: field(Schema.String, "Calendar in `calendars`."),
  eventId: field(Schema.String, "Google event ID. One meeting has it on every guest's calendar."),
  iCalUid: optional(Schema.String, "iCalendar UID. The same on every date of a series."),
  status: optional(
    Schema.String,
    "`confirmed`, `tentative` or `cancelled`. A cancelled row with `recurringEventId` is a skipped date of the series.",
  ),
  eventType: optional(
    Schema.String,
    "`default`, `outOfOffice`, `focusTime`, `workingLocation`, `birthday` or `fromGmail`.",
  ),
  htmlLink: optional(Schema.String, "Link to the event in Google Calendar."),
  summary: optional(Schema.String, "Title."),
  description: optional(Schema.String, "Notes. May hold HTML."),
  location: optional(Schema.String, "Location, as free text."),
  colorId: optional(Schema.String, "Color in `colors`, with kind `event`."),
  eventLabelId: optional(Schema.String, "Label in the calendar's `eventLabels`."),
  creator: optional(PersonSchema, "Who created the event."),
  organizer: optional(PersonSchema, "Organizer. Can be a calendar, not a person."),
  start: optional(
    Schema.Date,
    "Start, inclusive. All-day events start at midnight UTC of their date. For a series, the start of its first date.",
  ),
  end: optional(
    Schema.Date,
    "End, exclusive. All-day events end at midnight UTC of the day after.",
  ),
  allDay: optional(Schema.Boolean, "Whether the event lasts whole days, with no times."),
  startTimeZone: optional(Schema.String, "Time zone of the start, such as Europe/Berlin."),
  endTimeZone: optional(Schema.String, "Time zone of the end."),
  endTimeUnspecified: optional(Schema.Boolean, "Whether the event has no real end time."),
  recurrence: optional(
    Schema.Array(Schema.String),
    "RRULE, EXRULE, RDATE and EXDATE lines of a series, as in RFC 5545.",
  ),
  recurringEventId: optional(Schema.String, "Event ID of the series this date belongs to."),
  originalStartTime: optional(
    Schema.Date,
    "Start this date had in the series, before any move. Identifies the date.",
  ),
  transparency: optional(Schema.String, "`opaque` shows as busy, `transparent` as free."),
  visibility: optional(Schema.String, "`default`, `public`, `private` or `confidential`."),
  sequence: optional(Long, "iCalendar sequence number."),
  attendees: optional(Schema.Array(AttendeeSchema), "Guests, including the organizer."),
  attendeesOmitted: optional(Schema.Boolean, "Whether Google left out some guests."),
  privateProperties: optional(StringMap, "Properties apps saved on this calendar's copy only."),
  sharedProperties: optional(StringMap, "Properties apps saved on every guest's copy."),
  hangoutLink: optional(Schema.String, "Google Meet link."),
  conference: optional(
    Schema.Struct({
      id: optional(Schema.String, "Meeting ID. For Google Meet, the meeting code."),
      solutionType: optional(Schema.String, "Meeting type, such as `hangoutsMeet` or `addOn`."),
      solutionName: optional(Schema.String, "Name shown to users, such as Google Meet."),
      notes: optional(Schema.String, "Notes for the meeting. May hold HTML."),
      entryPoints: optional(
        Schema.Array(
          Schema.Struct({
            type: optional(Schema.String, "`video`, `phone`, `sip` or `more`."),
            uri: optional(Schema.String, "Link, phone number (tel:) or SIP address."),
            label: optional(Schema.String, "Text shown for the link or number."),
            meetingCode: optional(Schema.String, "Meeting code."),
            pin: optional(Schema.String, "PIN."),
            accessCode: optional(Schema.String, "Access code."),
            passcode: optional(Schema.String, "Passcode."),
            password: optional(Schema.String, "Password."),
            regionCode: optional(Schema.String, "Country of a phone number, such as SE."),
            entryPointFeatures: optional(
              Schema.Array(Schema.String),
              "Features of the entry point, such as `toll` or `tollFree`.",
            ),
          }),
        ),
        "Ways to join.",
      ),
    }),
    "Online meeting, such as Google Meet or Zoom.",
  ),
  guestsCanInviteOthers: optional(Schema.Boolean, "Whether guests can invite others."),
  guestsCanModify: optional(Schema.Boolean, "Whether guests can edit the event."),
  guestsCanSeeOtherGuests: optional(Schema.Boolean, "Whether guests can see the guest list."),
  privateCopy: optional(Schema.Boolean, "Whether changes don't reach other guests' copies."),
  locked: optional(Schema.Boolean, "Whether the main fields can't be changed on this copy."),
  reminders: optional(
    RemindersSchema,
    "The user's reminders. Changing them doesn't change `updated`.",
  ),
  source: optional(SourceSchema, "Where the event came from, such as a web page."),
  attachments: optional(Schema.Array(AttachmentSchema), "Attached files."),
  workingLocation: optional(
    WorkingLocationSchema,
    "Where the user works, on `workingLocation` events.",
  ),
  outOfOffice: optional(OutOfOfficeSchema, "Settings of `outOfOffice` events."),
  focusTime: optional(FocusTimeSchema, "Settings of `focusTime` events."),
  birthday: optional(BirthdaySchema, "Settings of `birthday` events."),
  created: optional(Schema.Date, "Time the event was created."),
  updated: optional(Schema.Date, "Time the event last changed."),
  version: field(
    Schema.Date,
    "`updated`, or the read time when Google leaves it out of a cancelled event.",
  ),
};

export const EventSchema = Schema.Struct({
  ...rowFields,
  _af_deleted: field(Schema.Boolean, "Whether the event was deleted."),
})
  .annotate({
    description:
      "Events of each calendar. A recurring event is one row, plus a row for each changed or skipped date.",
  })
  .pipe(Iceberg.identifier("id"));

export const EventInstanceSchema = Schema.Struct({
  ...rowFields,
  _af_deleted: field(Schema.Boolean, "Whether the date was deleted or skipped."),
})
  .annotate({
    description:
      "Every date of every event: a series has a row per date, up to the 730 dates Google expands.",
  })
  .pipe(Iceberg.identifier("id"));

export type Event = Schema.Schema.Type<typeof EventSchema>;
export type EventInstance = Schema.Schema.Type<typeof EventInstanceSchema>;
