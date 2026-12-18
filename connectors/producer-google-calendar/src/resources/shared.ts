import { ConnectorError } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Schema } from "effect";

import type { GoogleCalendarClientService, Params } from "../client/client";

import { CalendarListApiSchema, type CalendarListEntry } from "../schemas/calendars";

export const changesInterval = Duration.minutes(5);

export type ResourceContext = {
  readonly client: GoogleCalendarClientService;
  /** Every calendar in the user's list, with entries Google marks deleted. */
  readonly calendars: Effect.Effect<ReadonlyArray<CalendarListEntry>, ConnectorError>;
  /** Whether the calendar is live and `GOOGLE_CALENDAR_IDS` picks it. */
  readonly selected: (calendar: CalendarListEntry) => boolean;
};

export const makeContext = (
  client: GoogleCalendarClientService,
  calendarIds: ReadonlyArray<string> | undefined,
): ResourceContext => ({
  client,
  calendars: client
    .sync(CalendarListApiSchema, "/users/me/calendarList", {
      maxResults: 250,
      showHidden: true,
      showDeleted: true,
    })
    .pipe(Effect.map(({ items }) => items)),
  // Users often write `primary` for their own calendar, as the API allows.
  selected: (calendar) =>
    calendar.deleted !== true &&
    (calendarIds === undefined ||
      calendarIds.includes(calendar.id) ||
      (calendar.primary === true && calendarIds.includes("primary"))),
});

/** Read-only check: one item of a list, decoded. */
export const checkList = <A>(
  client: GoogleCalendarClientService,
  schema: Schema.Decoder<A>,
  path: string,
  params: Params = {},
) =>
  client
    .get(Schema.Struct({ items: Schema.optional(Schema.Array(schema)) }), path, {
      ...params,
      maxResults: 1,
    })
    .pipe(Effect.asVoid);

export const calendarPath = (calendarId: string, path = "") =>
  `/calendars/${encodeURIComponent(calendarId)}${path}`;

export const SyncStateSchema = Schema.Struct({
  syncToken: Schema.optionalKey(Schema.String),
  pageToken: Schema.optionalKey(Schema.String),
});
export type SyncState = Schema.Schema.Type<typeof SyncStateSchema>;

export const CalendarSyncSchema = Schema.Record(Schema.String, SyncStateSchema);

/**
 * The first cursor is the engine's ISO start time, which means "read
 * everything". Later cursors are the JSON state.
 */
export const decodeCursor = <S extends Schema.Codec<unknown>>(schema: S, empty: S["Type"]) => {
  const codec = Schema.Union([Schema.fromJsonString(schema), Schema.DateTimeUtcFromString]);
  return (cursor: string | number | Date) =>
    Schema.decodeUnknownEffect(codec)(String(cursor)).pipe(
      Effect.map((value) => (DateTime.isDateTime(value) ? empty : value)),
      Effect.mapError(
        (cause) => new ConnectorError({ message: `Invalid cursor: ${String(cursor)}`, cause }),
      ),
    );
};
