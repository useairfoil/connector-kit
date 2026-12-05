import { ConnectorError } from "@useairfoil/connector-kit";
import { Array as Arr, DateTime, Effect, Option, Order } from "effect";
import ICAL from "ical.js";

import type { Calendar } from "../schemas/calendars";
import type { Event } from "../schemas/events";

type Component = InstanceType<typeof ICAL.Component>;
type Property = InstanceType<typeof ICAL.Property>;
type Time = InstanceType<typeof ICAL.Time>;

type EventDraft = Omit<Event, "readAt">;

// ical.js types its values loosely, so each read narrows to what we keep.
const asString = (value: unknown) => (typeof value === "string" ? value : undefined);

const text = (component: Component, name: string) =>
  asString(component.getFirstPropertyValue(name));

const param = (property: Property, name: string) => asString(property.getFirstParameter(name));

const stripMailto = (value: string) => value.replace(/^mailto:/i, "");

/**
 * ical.js resolves a TZID from the file's own VTIMEZONE. Floating times and
 * TZIDs the file doesn't define come back in its local zone, so their wall
 * clock is read in `zone`, else in UTC.
 */
const toDate = (time: Time, zone: string | undefined) => {
  if (!time.isDate && time.zone !== ICAL.Timezone.localTimezone) {
    return new Date(time.toUnixTime() * 1000);
  }
  const parts = {
    year: time.year,
    month: time.month,
    day: time.day,
    hour: time.hour,
    minute: time.minute,
    second: time.second,
  };
  const zoned =
    time.isDate || zone === undefined
      ? undefined
      : Option.getOrUndefined(
          DateTime.makeZoned(parts, { timeZone: zone, adjustForTimeZone: true }),
        );
  return DateTime.toDateUtc(zoned ?? DateTime.makeUnsafe(parts));
};

const timeOf = (component: Component, name: string, calendarZone?: string) => {
  const property = component.getFirstProperty(name);
  const time = property?.getFirstValue();
  if (!property || !(time instanceof ICAL.Time)) return undefined;
  const tzid = param(property, "tzid");
  return { tzid, allDay: time.isDate, date: toDate(time, tzid ?? calendarZone) };
};

const dateList = (component: Component, name: string, calendarZone?: string) =>
  component.getAllProperties(name).flatMap((property) =>
    property
      .getValues()
      .filter((value): value is Time => value instanceof ICAL.Time)
      .map((value) => toDate(value, param(property, "tzid") ?? calendarZone)),
  );

const eventDraft = (
  component: Component,
  calendarId: string,
  calendarZone: string | undefined,
): EventDraft | undefined => {
  const uid = text(component, "uid");
  const start = timeOf(component, "dtstart", calendarZone);
  if (uid === undefined || start === undefined) return undefined;

  const end =
    timeOf(component, "dtend", calendarZone)?.date ??
    toDate(new ICAL.Event(component).endDate, start.tzid ?? calendarZone);
  const recurrenceId = timeOf(component, "recurrence-id", calendarZone)?.date;
  const rule = component.getFirstPropertyValue("rrule");
  const sequence = component.getFirstPropertyValue("sequence");
  const organizer = component.getFirstProperty("organizer");
  const organizerValue = asString(organizer?.getFirstValue());

  return {
    id: [calendarId, uid, ...(recurrenceId ? [recurrenceId.toISOString()] : [])].join(":"),
    calendarId,
    uid,
    recurrenceId,
    summary: text(component, "summary"),
    description: text(component, "description"),
    location: text(component, "location"),
    url: text(component, "url"),
    status: text(component, "status"),
    transparency: text(component, "transp"),
    classification: text(component, "class"),
    start: start.date,
    end,
    allDay: start.allDay,
    timeZone: start.tzid,
    recurrenceRule: rule instanceof ICAL.Recur ? rule.toString() : undefined,
    recurrenceDates: dateList(component, "rdate", calendarZone),
    exceptionDates: dateList(component, "exdate", calendarZone),
    organizer:
      organizer && organizerValue !== undefined
        ? { email: stripMailto(organizerValue), name: param(organizer, "cn") }
        : undefined,
    attendees: component.getAllProperties("attendee").flatMap((attendee) => {
      const value = asString(attendee.getFirstValue());
      if (value === undefined) return [];
      const rsvp = param(attendee, "rsvp")?.toUpperCase();
      return [
        {
          email: stripMailto(value),
          name: param(attendee, "cn"),
          role: param(attendee, "role"),
          status: param(attendee, "partstat"),
          type: param(attendee, "cutype"),
          rsvp: rsvp === undefined ? undefined : rsvp === "TRUE",
        },
      ];
    }),
    categories: component
      .getAllProperties("categories")
      .flatMap((property): ReadonlyArray<unknown> => property.getValues())
      .flatMap((value) => (typeof value === "string" ? [value] : [])),
    sequence: typeof sequence === "number" ? BigInt(sequence) : undefined,
    createdAt: timeOf(component, "created")?.date,
    lastModifiedAt: timeOf(component, "last-modified")?.date,
  };
};

export const parseCalendar = (
  source: { readonly id: string; readonly host: string },
  body: string,
): Effect.Effect<
  {
    readonly calendar: Omit<Calendar, "readAt">;
    readonly events: ReadonlyArray<EventDraft>;
    readonly skipped: number;
  },
  ConnectorError
> =>
  Effect.gen(function* () {
    const root = yield* Effect.try({
      try: () => new ICAL.Component(ICAL.parse(body)),
      catch: (cause) =>
        new ConnectorError({
          message: `Calendar ${source.id} is not a valid iCalendar file`,
          cause,
        }),
    });

    const timeZone = text(root, "x-wr-timezone");
    const calendar = {
      id: source.id,
      host: source.host,
      name: text(root, "name") ?? text(root, "x-wr-calname"),
      description: text(root, "description") ?? text(root, "x-wr-caldesc"),
      timeZone,
      color: text(root, "color"),
      productId: text(root, "prodid"),
    };
    const all = root
      .getAllSubcomponents("vevent")
      .map((component) => eventDraft(component, source.id, timeZone));
    // Google can list the same events in a different order on each download. Sorted,
    // the same content gives the same drafts and the same hash.
    const events = Arr.sortWith(
      all.filter((event) => event !== undefined),
      (event) => event.id,
      Order.String,
    );
    return { calendar, events, skipped: all.length - events.length };
  });
