import type { Demo } from "@useairfoil/connector-kit";

import { DateTime } from "effect";

import type { AclRule } from "../schemas/acl";
import type { Calendar } from "../schemas/calendars";
import type { Event } from "../schemas/events";

const people = [
  ["Maya Chen", "maya.chen@acme.example"],
  ["Daniel Okafor", "daniel.okafor@acme.example"],
  ["Sofia Rossi", "sofia.rossi@acme.example"],
  ["Liam Walsh", "liam.walsh@acme.example"],
  ["Priya Natarajan", "priya.natarajan@acme.example"],
  ["Jonas Berg", "jonas.berg@acme.example"],
  ["Hana Sato", "hana.sato@acme.example"],
  ["Carlos Mendes", "carlos.mendes@acme.example"],
  ["Grace Kim", "grace.kim@partner.example"],
  ["Tom Becker", "tom.becker@partner.example"],
] as const;

const teams = [
  ["Platform team", "Europe/Berlin"],
  ["Sales", "America/New_York"],
  ["Design", "Europe/London"],
  ["Support", "Asia/Kolkata"],
] as const;

const meetings = [
  ["Design review", 60],
  ["Quarterly planning", 120],
  ["Customer call: Northwind", 45],
  ["Interview: Backend engineer", 60],
  ["Sprint retro", 60],
  ["Roadmap sync", 30],
  ["Security training", 90],
  ["Budget review", 45],
  ["Demo day prep", 30],
  ["Lunch with Grace", 60],
] as const;

const responses = ["accepted", "accepted", "accepted", "tentative", "declined", "needsAction"];

const singleEvents = 30;

type Person = (typeof people)[number];

/**
 * One group is one team calendar: its sharing rules and about 40 events over
 * the last year and the next three months. Two series each have a moved date
 * and a skipped one, and one event was deleted. `event_instances` has the same
 * events, with each series expanded to its dates.
 */
export const calendarRows = (index: number, context: Demo.DemoContext) => {
  const { faker, now } = context;
  const [team, timeZone] = teams[index % teams.length] ?? teams[0];
  const owner = people[index % people.length] ?? people[0];
  const calendarId = `c_${faker.string.hexadecimal({ length: 26, casing: "lower", prefix: "" })}@group.calendar.google.com`;
  const today = DateTime.makeZonedUnsafe(now, { timeZone });
  const at = (days: number, hour: number, minute = 0) =>
    DateTime.toDateUtc(
      DateTime.setParts(DateTime.add(today, { days }), {
        hour,
        minute,
        second: 0,
        millisecond: 0,
      }),
    );
  const date = (days: number) =>
    DateTime.toDateUtc(DateTime.startOf(DateTime.add(DateTime.makeUnsafe(now), { days }), "day"));
  const minutesLater = (start: Date, minutes: number) =>
    new Date(start.getTime() + minutes * 60_000);
  const daysBefore = (time: Date, days: number) =>
    new Date(Math.min(time.getTime(), now.getTime()) - days * 86_400_000);

  const eventId = () => faker.string.alphanumeric({ length: 26, casing: "lower" });
  const person = ([displayName, email]: Person) => ({ email, displayName });
  const attendees = (organizer: Person, count: number) => [
    { ...person(organizer), organizer: true, responseStatus: "accepted" },
    ...faker.helpers
      .arrayElements(
        people.filter((other) => other !== organizer),
        count,
      )
      .map((guest) => ({
        ...person(guest),
        responseStatus: faker.helpers.arrayElement(responses),
      })),
  ];
  const meet = () => {
    const code = `${faker.string.alpha({ length: 3, casing: "lower" })}-${faker.string.alpha({ length: 4, casing: "lower" })}-${faker.string.alpha({ length: 3, casing: "lower" })}`;
    return {
      hangoutLink: `https://meet.google.com/${code}`,
      conference: {
        id: code,
        solutionType: "hangoutsMeet",
        solutionName: "Google Meet",
        entryPoints: [
          {
            type: "video",
            uri: `https://meet.google.com/${code}`,
            label: `meet.google.com/${code}`,
          },
          {
            type: "phone",
            uri: `tel:+49-30-${faker.string.numeric(8)}`,
            label: `+49 30 ${faker.string.numeric(8)}`,
            pin: faker.string.numeric(9),
          },
        ],
      },
    };
  };
  const base = (id: string, created: Date) => ({
    id: `${calendarId}:${id}`,
    calendarId,
    eventId: id,
    iCalUid: `${id}@google.com`,
    status: "confirmed",
    eventType: "default",
    htmlLink: `https://www.google.com/calendar/event?eid=${Buffer.from(`${id} ${calendarId}`).toString("base64url")}`,
    creator: person(owner),
    organizer: { email: calendarId, displayName: team, self: true },
    startTimeZone: timeZone,
    endTimeZone: timeZone,
    transparency: "opaque",
    visibility: "default",
    sequence: 0n,
    reminders: { useDefault: true },
    created,
    updated: created,
    version: created,
    _af_deleted: false,
  });

  const events: Array<Event> = [];
  const instances: Array<Event> = [];

  const series = [
    { summary: "Weekly team sync", firstDay: -364, every: 7, hour: 10, minutes: 30, guests: 5 },
    { summary: "1:1 with manager", firstDay: -357, every: 14, hour: 15, minutes: 30, guests: 1 },
  ];
  for (const { summary, firstDay, every, hour, minutes, guests } of series) {
    const id = eventId();
    const created = daysBefore(at(firstDay, hour), 5);
    const dateOf = (n: number) => at(firstDay + n * every, hour);
    const first = dateOf(0);
    const master: Event = {
      ...base(id, created),
      summary,
      description: faker.lorem.sentence(),
      start: first,
      end: minutesLater(first, minutes),
      allDay: false,
      recurrence: [every === 7 ? "RRULE:FREQ=WEEKLY" : "RRULE:FREQ=WEEKLY;INTERVAL=2"],
      attendees: attendees(owner, guests),
      ...meet(),
    };
    events.push(master);

    const moved = 30;
    const skipped = 12;
    const count = Math.floor((-firstDay + 90) / every);
    for (let n = 0; n < count; n++) {
      const original = dateOf(n);
      const start = n === moved ? minutesLater(original, 60) : original;
      const changed = n === moved || n === skipped;
      const updated = changed ? daysBefore(original, 2) : created;
      // Instance IDs end with the original start, such as `_20261207T090000Z`.
      const instanceId = `${id}_${original.toISOString().replace(/[-:]|\.\d+/g, "")}`;
      const row: Event = {
        ...master,
        id: `${calendarId}:${instanceId}`,
        eventId: instanceId,
        recurrence: undefined,
        recurringEventId: id,
        originalStartTime: original,
        start,
        end: minutesLater(start, minutes),
        status: n === skipped ? "cancelled" : "confirmed",
        sequence: changed ? 1n : 0n,
        updated,
        version: updated,
      };
      // The series row keeps moved and skipped dates as their own rows.
      if (changed) events.push(row);
      instances.push({ ...row, _af_deleted: n === skipped });
    }
  }

  for (let n = 0; n < singleEvents; n++) {
    const days = Math.round(-365 + (n * 455) / singleEvents) + faker.number.int({ min: 0, max: 6 });
    const id = eventId();
    const kind = n % 10;
    if (kind === 3) {
      const start = date(days);
      const created = daysBefore(start, faker.number.int({ min: 7, max: 30 }));
      events.push({
        ...base(id, created),
        summary: faker.helpers.arrayElement(["Company offsite", "Public holiday", "Team day"]),
        start,
        end: new Date(start.getTime() + faker.number.int({ min: 1, max: 3 }) * 86_400_000),
        allDay: true,
        startTimeZone: undefined,
        endTimeZone: undefined,
        transparency: "transparent",
      });
      continue;
    }
    if (kind === 6 || kind === 8) {
      const outOfOffice = kind === 6;
      const start = at(days, outOfOffice ? 9 : 13);
      const created = daysBefore(start, 3);
      events.push({
        ...base(id, created),
        eventType: outOfOffice ? "outOfOffice" : "focusTime",
        summary: outOfOffice ? "Out of office" : "Focus time",
        start,
        end: minutesLater(start, outOfOffice ? 540 : 120),
        allDay: false,
        visibility: "public",
        ...(outOfOffice
          ? {
              outOfOffice: {
                autoDeclineMode: "declineAllConflictingInvitations",
                declineMessage: "I'm away. I'll reply when I'm back.",
              },
            }
          : {
              focusTime: {
                autoDeclineMode: "declineOnlyNewConflictingInvitations",
                chatStatus: "doNotDisturb",
              },
            }),
      });
      continue;
    }

    const [summary, minutes] = faker.helpers.arrayElement(meetings);
    const start = at(
      days,
      faker.number.int({ min: 9, max: 16 }),
      faker.helpers.arrayElement([0, 30]),
    );
    const created = daysBefore(start, faker.number.int({ min: 2, max: 21 }));
    const organizer = faker.helpers.arrayElement(people);
    const row: Event = {
      ...base(id, created),
      summary,
      description: faker.datatype.boolean() ? faker.lorem.sentences(2) : undefined,
      start,
      end: minutesLater(start, minutes),
      allDay: false,
      organizer: person(organizer),
      attendees: attendees(organizer, faker.number.int({ min: 1, max: 4 })),
      guestsCanModify: n % 4 === 0,
      ...(summary.startsWith("Lunch") ? { location: "Cafe Lindner" } : meet()),
    };
    const updated = daysBefore(start, 1);
    events.push(
      n === 17
        ? { ...row, status: "cancelled", updated, version: updated, _af_deleted: true }
        : row,
    );
  }

  // Single events are the same row in both tables.
  instances.push(
    ...events.filter(
      (event) => event.recurrence === undefined && event.recurringEventId === undefined,
    ),
  );

  const calendar: Calendar = {
    id: calendarId,
    summary: team,
    description: `Shared calendar of the ${team} team.`,
    timeZone,
    dataOwner: owner[1],
    accessRole: "owner",
    selected: true,
    colorId: `${(index % 24) + 1}`,
    defaultReminders: [{ method: "popup", minutes: 10 }],
    notificationTypes: ["eventCreation", "eventChange", "eventCancellation"],
    conferenceSolutionTypes: ["hangoutsMeet"],
    readAt: now,
    _af_deleted: false,
  };

  const rule = (ruleId: string, scopeType: string, role: string, scopeValue?: string): AclRule => ({
    id: `${calendarId}:${ruleId}`,
    calendarId,
    ruleId,
    scopeType,
    scopeValue,
    role,
    readAt: now,
    _af_deleted: role === "none",
  });
  const [reader, writer, removed] = faker.helpers.arrayElements(
    people.filter((other) => other !== owner),
    3,
  );

  return {
    calendars: [calendar],
    acl_rules: [
      rule(`user:${calendarId}`, "user", "owner", calendarId),
      rule(`user:${owner[1]}`, "user", "owner", owner[1]),
      rule(`user:${writer[1]}`, "user", "writer", writer[1]),
      rule(`user:${reader[1]}`, "user", "reader", reader[1]),
      rule(`user:${removed[1]}`, "user", "none", removed[1]),
      rule("domain:acme.example", "domain", "freeBusyReader", "acme.example"),
    ],
    events,
    event_instances: instances,
  };
};
