import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, readAt } from "./shared";

export const CalendarSchema = Schema.Struct({
  id: field(
    Schema.String,
    "First 16 hex characters of the SHA-256 of the feed URL. A new URL gives a new ID.",
  ),
  host: field(Schema.String, "Host of the feed URL, such as calendar.google.com."),
  name: field(Schema.optional(Schema.String), "Calendar name, from NAME or X-WR-CALNAME."),
  description: field(
    Schema.optional(Schema.String),
    "Calendar description, from DESCRIPTION or X-WR-CALDESC.",
  ),
  timeZone: field(
    Schema.optional(Schema.String),
    "Default time zone of the calendar, from X-WR-TIMEZONE.",
  ),
  color: field(Schema.optional(Schema.String), "Calendar color, from COLOR."),
  productId: field(Schema.optional(Schema.String), "App that built the feed, from PRODID."),
  readAt,
})
  .annotate({ description: "iCalendar feeds, one row per feed URL." })
  .pipe(Iceberg.identifier("id"));

export type Calendar = Schema.Schema.Type<typeof CalendarSchema>;
