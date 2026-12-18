import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Schema } from "effect";
import { createHash } from "node:crypto";

import {
  type Calendar,
  CalendarDetailApiSchema,
  CalendarListApiSchema,
  type CalendarListEntry,
  CalendarSchema,
} from "../schemas/calendars";
import {
  calendarPath,
  checkList,
  changesInterval,
  decodeCursor,
  type ResourceContext,
} from "./shared";

type CalendarDetail = Schema.Schema.Type<typeof CalendarDetailApiSchema>;

const CursorSchema = Schema.Struct({
  /** Every calendar in the list, to find the ones that left it. */
  ids: Schema.Array(Schema.String),
  /** A hash of each sent calendar, to skip the ones that didn't change. */
  hashes: Schema.Record(Schema.String, Schema.String),
});

const decode = decodeCursor(CursorSchema, { ids: [], hashes: {} });

const toRow = (
  entry: CalendarListEntry,
  { workingHours, labelProperties }: CalendarDetail,
  readAt: Date,
): Calendar => ({
  id: entry.id,
  summary: entry.summary,
  summaryOverride: entry.summaryOverride,
  description: entry.description,
  location: entry.location,
  timeZone: entry.timeZone,
  dataOwner: entry.dataOwner,
  accessRole: entry.accessRole,
  primary: entry.primary,
  hidden: entry.hidden,
  selected: entry.selected,
  colorId: entry.colorId,
  backgroundColor: entry.backgroundColor,
  foregroundColor: entry.foregroundColor,
  defaultReminders: entry.defaultReminders,
  notificationTypes: entry.notificationSettings?.notifications?.map(({ type }) => type),
  conferenceSolutionTypes: entry.conferenceProperties?.allowedConferenceSolutionTypes,
  autoAcceptInvitations: entry.autoAcceptInvitations,
  workingHoursEnabled: workingHours?.workingHoursEnabled,
  workingHours: workingHours?.availableTimes?.map((time) => ({
    dayOfWeek: time.dayOfWeek,
    startMinute: time.periodStart,
    endMinute: time.periodEnd,
  })),
  eventLabels: labelProperties?.eventLabels,
  readAt,
  _af_deleted: false,
});

const hash = (value: object) =>
  createHash("sha256").update(JSON.stringify(value)).digest("hex").slice(0, 16);

/**
 * The list is read in full every run. Its sync token and etags miss changes
 * the owner makes, such as a new name, so they don't help here. A calendar
 * that left the list is deleted. One the filter no longer picks is not.
 */
export const makeCalendars = ({ client, calendars, selected }: ResourceContext) =>
  Resource.entity({
    name: "calendars",
    rowSchema: CalendarSchema,
    version: "readAt",
    check: checkList(client, CalendarListApiSchema, "/users/me/calendarList").pipe(
      Effect.andThen(client.get(CalendarDetailApiSchema, calendarPath("primary"))),
      Effect.asVoid,
    ),
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const previous = yield* decode(cursor);
          const list = yield* calendars;
          const details = yield* Effect.forEach(
            list.filter(selected),
            (entry) =>
              client
                .get(CalendarDetailApiSchema, calendarPath(entry.id))
                .pipe(Effect.map((detail) => ({ entry, detail }))),
            { concurrency: "unbounded" },
          );
          const readAt = yield* DateTime.nowAsDate;
          const read = details.map(({ entry, detail }) => toRow(entry, detail, readAt));
          // Without `readAt`, so a calendar that didn't change keeps its hash.
          const hashes = Object.fromEntries(
            read.map(({ readAt: _, ...calendar }) => [calendar.id, hash(calendar)]),
          );
          // Google keeps deleted entries for a while, but doesn't say how long.
          const ids = list.filter((entry) => entry.deleted !== true).map((entry) => entry.id);
          const rows: ReadonlyArray<Calendar | Pick<Calendar, "id" | "readAt" | "_af_deleted">> = [
            ...read.filter((calendar) => previous.hashes[calendar.id] !== hashes[calendar.id]),
            ...previous.ids
              .filter((id) => !ids.includes(id))
              .map((id) => ({ id, readAt, _af_deleted: true })),
          ];
          return { rows, cursor: JSON.stringify({ ids, hashes }) };
        }),
    }),
  });
