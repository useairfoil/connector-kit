import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, Optional, readAt } from "./shared";

const ApiCalendarSchema = Schema.Struct({
  externalId: Schema.String,
  integration: Schema.optional(Schema.String),
  name: Schema.optional(Schema.String),
  email: Schema.optional(Schema.String),
  primary: Optional(Schema.Boolean),
  readOnly: Schema.Boolean,
  isSelected: Schema.Boolean,
  credentialId: Long,
});

/** `/v2/calendars` groups calendars by connected account. */
export const ConnectedCalendarsSchema = Schema.Struct({
  connectedCalendars: Schema.Array(
    Schema.Struct({
      integration: Schema.Struct({ slug: Schema.String }),
      credentialId: Long,
      calendars: Schema.optional(Schema.Array(ApiCalendarSchema)),
    }),
  ),
  // `{}` when no calendar is connected.
  destinationCalendar: Schema.NullOr(
    Schema.Struct({
      externalId: Optional(Schema.String),
      credentialId: Optional(Long),
    }),
  ),
});

export const CalendarSchema = Schema.Struct({
  id: field(Schema.String, "Connected account ID and calendar ID, joined by `:`."),
  credentialId: field(Long, "ID of the connected account."),
  integration: field(Schema.String, "Calendar app, such as `google-calendar`."),
  externalId: field(Schema.String, "Calendar ID in the calendar app."),
  name: field(Optional(Schema.String), "Calendar name."),
  email: field(Optional(Schema.String), "Email of the calendar account."),
  primary: field(Optional(Schema.Boolean), "Whether it is the account's main calendar."),
  readOnly: field(Schema.Boolean, "Whether Cal.com can only read it."),
  isSelected: field(Schema.Boolean, "Whether its events block availability."),
  isDestination: field(Schema.Boolean, "Whether new bookings are added to it."),
  readAt,
})
  .annotate({ description: "Calendars connected by the API key's user." })
  .pipe(Iceberg.identifier("id"));

export const ConferencingAppFields = {
  id: field(Long, "ID of the connected app."),
  type: field(Schema.String, "App type, such as `google_video` or `zoom_video`."),
  userId: field(Long, "User who connected it."),
  invalid: field(Optional(Schema.Boolean), "Whether the connection is broken."),
};

export const ConferencingAppSchema = Schema.Struct({
  ...ConferencingAppFields,
  readAt,
})
  .annotate({ description: "Video apps connected by the API key's user." })
  .pipe(Iceberg.identifier("id"));

export type Calendar = Schema.Schema.Type<typeof CalendarSchema>;
export type ConferencingApp = Schema.Schema.Type<typeof ConferencingAppSchema>;
