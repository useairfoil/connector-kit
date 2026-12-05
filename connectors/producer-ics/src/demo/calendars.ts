import type { Demo } from "@useairfoil/connector-kit";

import { createHash } from "node:crypto";

import type { Event } from "../schemas/events";

import {
  allDayEvents,
  clock,
  feeds,
  later,
  meetings,
  partStats,
  people,
  rooms,
  type Rows,
} from "./shared";

const singleEvents = 33;

/**
 * One group is one calendar: its feed row, about 40 events over the last year
 * and the next three months, and two recurring events, each with a moved
 * instance and cancelled ones.
 */
export const calendarRows = (index: number, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const [host, productId, timeZone] = feeds[index % feeds.length] ?? feeds[0];
  const { at, date, daysAgo } = clock(context, timeZone);
  const calendarId = createHash("sha256")
    .update(`https://${host}/calendar/demo/${index}/basic.ics`)
    .digest("hex")
    .slice(0, 16);
  const owner = people[index % people.length] ?? people[0];
  const uid = () =>
    host === "calendar.google.com"
      ? `${faker.string.alphanumeric({ length: 26, casing: "lower" })}@google.com`
      : faker.string.uuid().toUpperCase();
  const meetLink = () =>
    `https://meet.google.com/${faker.string.alpha({ length: 3, casing: "lower" })}-${faker.string.alpha({ length: 4, casing: "lower" })}-${faker.string.alpha({ length: 3, casing: "lower" })}`;
  const base = { calendarId, readAt: now, recurrenceDates: [], exceptionDates: [], categories: [] };

  const attendees = (organizer: (typeof people)[number], count: number) => [
    {
      email: organizer[1],
      name: organizer[0],
      role: "CHAIR",
      status: "ACCEPTED",
      type: "INDIVIDUAL",
    },
    ...faker.helpers
      .arrayElements(
        people.filter((person) => person !== organizer),
        count,
      )
      .map(([name, email]) => ({
        email,
        name,
        role: "REQ-PARTICIPANT",
        status: faker.helpers.arrayElement(partStats),
        type: "INDIVIDUAL",
        rsvp: true,
      })),
  ];

  const events: Array<Event> = [];

  const series = [
    { summary: "Weekly team sync", firstDay: -364, every: 7, hours: 10, count: 4 },
    { summary: "1:1 check-in", firstDay: -360, every: 14, hours: 15, count: 1 },
  ];
  for (const { summary, firstDay, every, hours, count } of series) {
    const seriesUid = uid();
    const created = daysAgo(-firstDay + 7);
    const instance = (n: number) => at(firstDay + n * every, hours);
    const master = {
      ...base,
      id: `${calendarId}:${seriesUid}`,
      uid: seriesUid,
      summary,
      location: meetLink(),
      status: "CONFIRMED",
      transparency: "OPAQUE",
      start: instance(0),
      end: later(instance(0), { minutes: 30 }),
      allDay: false,
      timeZone,
      recurrenceRule: every === 7 ? "FREQ=WEEKLY" : "FREQ=WEEKLY;INTERVAL=2",
      exceptionDates: [instance(20)],
      organizer: { email: owner[1], name: owner[0] },
      attendees: attendees(owner, count),
      sequence: 0n,
      createdAt: created,
      lastModifiedAt: created,
    };
    events.push(master);

    const moved = instance(30);
    const overrides = [
      { n: 30, start: later(moved, { hours: 1 }), status: "CONFIRMED" },
      { n: 12, start: instance(12), status: "CANCELLED" },
      ...(every === 7 ? [{ n: 41, start: instance(41), status: "CANCELLED" }] : []),
    ];
    for (const override of overrides) {
      const recurrenceId = instance(override.n);
      events.push({
        ...master,
        id: `${master.id}:${recurrenceId.toISOString()}`,
        recurrenceId,
        recurrenceRule: undefined,
        exceptionDates: [],
        status: override.status,
        start: override.start,
        end: later(override.start, { minutes: 30 }),
        sequence: 1n,
        lastModifiedAt: daysAgo(Math.max(1, -override.n * every - firstDay + 2)),
      });
    }
  }

  for (let n = 0; n < singleEvents; n++) {
    const days = Math.round(-365 + (n * 455) / singleEvents) + faker.number.int({ min: 0, max: 6 });
    const eventUid = uid();
    const created = daysAgo(Math.max(1, -days + faker.number.int({ min: 3, max: 30 })));
    const organizer = faker.helpers.arrayElement(people);
    const fields = {
      ...base,
      id: `${calendarId}:${eventUid}`,
      uid: eventUid,
      timeZone,
      sequence: 0n,
      createdAt: created,
      lastModifiedAt: created,
    };

    if (n % 8 === 3) {
      const [summary, length] = faker.helpers.arrayElement(allDayEvents);
      events.push({
        ...fields,
        summary,
        status: "CONFIRMED",
        transparency: "TRANSPARENT",
        start: date(days),
        end: later(date(days), { days: length }),
        allDay: true,
        timeZone: undefined,
        organizer: { email: owner[1], name: owner[0] },
        attendees: [],
      });
      continue;
    }

    const [summary, minutes, call] = faker.helpers.arrayElement(meetings);
    const start = at(
      days,
      faker.number.int({ min: 9, max: 16 }),
      faker.helpers.arrayElement([0, 30]),
    );
    const room = call ? undefined : faker.helpers.arrayElement(rooms);
    events.push({
      ...fields,
      summary,
      description: faker.datatype.boolean() ? faker.lorem.sentences(2) : undefined,
      location: room?.[0],
      url: call ? meetLink() : undefined,
      status: n % 11 === 5 ? "TENTATIVE" : "CONFIRMED",
      transparency: "OPAQUE",
      classification: n % 9 === 4 ? "PRIVATE" : undefined,
      start,
      end: later(start, { minutes }),
      allDay: false,
      organizer: { email: organizer[1], name: organizer[0] },
      attendees: [
        ...attendees(organizer, faker.number.int({ min: 1, max: 4 })),
        ...(room
          ? [
              {
                email: room[1],
                name: room[0],
                role: "NON-PARTICIPANT",
                status: "ACCEPTED",
                type: "ROOM",
              },
            ]
          : []),
      ],
      categories: summary.startsWith("Interview") ? ["Hiring"] : [],
    });
  }

  return {
    calendars: [
      {
        id: calendarId,
        host,
        name: `${owner[0]} (work)`,
        description: index % 2 === 0 ? `Work calendar of ${owner[0]}.` : undefined,
        timeZone,
        color: host === "calendar.google.com" ? "#039BE5" : undefined,
        productId,
        readAt: now,
      },
    ],
    events,
  };
};
