import { ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect } from "effect";

import {
  type ApiEvent,
  type Event,
  EventApiSchema,
  EventInstanceSchema,
  EventSchema,
  type EventTime,
} from "../schemas/events";
import {
  CalendarSyncSchema,
  calendarPath,
  checkList,
  changesInterval,
  decodeCursor,
  type ResourceContext,
  type SyncState,
} from "./shared";

const decode = decodeCursor(CalendarSyncSchema, {});

/** All-day events have a date and no time, so they start at midnight UTC. */
const toDate = (time: EventTime | undefined) =>
  time?.dateTime ?? (time?.date === undefined ? undefined : new Date(`${time.date}T00:00:00Z`));

const toRow = (calendarId: string, event: ApiEvent, readAt: Date, deleted: boolean): Event => ({
  id: `${calendarId}:${event.id}`,
  calendarId,
  eventId: event.id,
  iCalUid: event.iCalUID,
  status: event.status,
  eventType: event.eventType,
  htmlLink: event.htmlLink,
  summary: event.summary,
  description: event.description,
  location: event.location,
  colorId: event.colorId,
  eventLabelId: event.eventLabelId,
  creator: event.creator,
  organizer: event.organizer,
  start: toDate(event.start),
  end: toDate(event.end),
  allDay: event.start === undefined ? undefined : event.start.date !== undefined,
  startTimeZone: event.start?.timeZone,
  endTimeZone: event.end?.timeZone,
  endTimeUnspecified: event.endTimeUnspecified,
  recurrence: event.recurrence,
  recurringEventId: event.recurringEventId,
  originalStartTime: toDate(event.originalStartTime),
  transparency: event.transparency,
  visibility: event.visibility,
  sequence: event.sequence,
  attendees: event.attendees,
  attendeesOmitted: event.attendeesOmitted,
  privateProperties: event.extendedProperties?.private,
  sharedProperties: event.extendedProperties?.shared,
  hangoutLink: event.hangoutLink,
  conference:
    event.conferenceData === undefined
      ? undefined
      : {
          id: event.conferenceData.conferenceId,
          solutionType: event.conferenceData.conferenceSolution?.key?.type,
          solutionName: event.conferenceData.conferenceSolution?.name,
          notes: event.conferenceData.notes,
          entryPoints: event.conferenceData.entryPoints?.map(({ entryPointType, ...entry }) => ({
            ...entry,
            type: entryPointType,
          })),
        },
  guestsCanInviteOthers: event.guestsCanInviteOthers,
  guestsCanModify: event.guestsCanModify,
  guestsCanSeeOtherGuests: event.guestsCanSeeOtherGuests,
  privateCopy: event.privateCopy,
  locked: event.locked,
  reminders: event.reminders,
  source: event.source,
  attachments: event.attachments,
  workingLocation: event.workingLocationProperties,
  outOfOffice: event.outOfOfficeProperties,
  focusTime: event.focusTimeProperties,
  birthday: event.birthdayProperties,
  created: event.created,
  updated: event.updated,
  version: event.updated ?? readAt,
  _af_deleted: deleted,
});

/**
 * Each calendar has its own sync token. A run reads one page of each calendar,
 * so a large first read is split over runs.
 */
const eventChanges = (
  { client, calendars, selected }: ResourceContext,
  singleEvents: boolean,
  isDeleted: (event: ApiEvent, deletedIds: ReadonlySet<string>) => boolean,
) => {
  const readPage = (
    calendarId: string,
    state: SyncState,
  ): Effect.Effect<{ items: ReadonlyArray<ApiEvent>; state: SyncState }, ConnectorError> =>
    client
      .page(EventApiSchema, calendarPath(calendarId, "/events"), {
        ...state,
        singleEvents,
        // The first read needs it to get deleted events. Sync reads always
        // include them.
        showDeleted: true,
        maxResults: 2500,
      })
      .pipe(
        Effect.map((page) => ({
          items: page.items,
          state:
            page.nextPageToken === undefined
              ? { syncToken: page.nextSyncToken }
              : { ...state, pageToken: page.nextPageToken },
        })),
        Effect.catchTag("SyncTokenExpired", () =>
          state.syncToken === undefined
            ? Effect.fail(
                new ConnectorError({
                  message: `Google Calendar API returned 410 for ${calendarId}`,
                }),
              )
            : Effect.logWarning(
                "Google Calendar sync token expired. Reading the calendar again.",
              ).pipe(
                Effect.annotateLogs({ calendar: calendarId }),
                Effect.andThen(readPage(calendarId, {})),
              ),
        ),
      );

  return Fetch.changes({
    cursor: Cursor.string(),
    interval: changesInterval,
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const previous = yield* decode(cursor);
        const reads = yield* Effect.forEach(
          (yield* calendars).filter(selected),
          (calendar) =>
            readPage(calendar.id, previous[calendar.id] ?? {}).pipe(
              Effect.map((read) => ({ calendarId: calendar.id, ...read })),
            ),
          { concurrency: "unbounded" },
        );
        const readAt = yield* DateTime.nowAsDate;
        const rows = reads.flatMap(({ calendarId, items }) => {
          const deletedIds = new Set(
            items.filter((event) => event.status === "cancelled").map((event) => event.id),
          );
          return items.map((event) =>
            toRow(calendarId, event, readAt, isDeleted(event, deletedIds)),
          );
        });
        return {
          rows,
          cursor: JSON.stringify(
            Object.fromEntries(reads.map(({ calendarId, state }) => [calendarId, state])),
          ),
          hasMore: reads.some(({ state }) => state.pageToken !== undefined),
        };
      }),
  });
};

const check = ({ client }: ResourceContext, singleEvents: boolean) =>
  checkList(client, EventApiSchema, calendarPath("primary", "/events"), { singleEvents });

/**
 * A cancelled event is deleted, unless it is a skipped date of a live series.
 * Google keeps those so clients know the date is gone, so they stay rows with
 * `status: cancelled`. When the series itself is deleted in the same read,
 * its skipped dates go too.
 */
export const makeEvents = (context: ResourceContext) =>
  Resource.entity({
    name: "events",
    rowSchema: EventSchema,
    version: "version",
    check: check(context, false),
    changes: eventChanges(
      context,
      false,
      (event, deletedIds) =>
        event.status === "cancelled" &&
        (event.recurringEventId === undefined || deletedIds.has(event.recurringEventId)),
    ),
  });

export const makeEventInstances = (context: ResourceContext) =>
  Resource.entity({
    name: "event_instances",
    rowSchema: EventInstanceSchema,
    version: "version",
    check: check(context, true),
    changes: eventChanges(context, true, (event) => event.status === "cancelled"),
  });
