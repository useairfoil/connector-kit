import type { Demo } from "@useairfoil/connector-kit";

import {
  bookingStatuses,
  calEvents,
  cancellationReasons,
  clock,
  companySizes,
  emailOf,
  eventTypes,
  people,
  routingForms,
  type Rows,
  teamPeople,
  userId,
} from "./shared";

const base58 = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";
// About 6 bookings a day, from 30 days ahead going back.
const perDay = 6;
const daysAhead = 30;

/**
 * One group is one booking. Team bookings sometimes come from a routing form,
 * and some groups add a guest to a Cal Event.
 */
export const bookingRows = (index: number, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const { at, daysAgo, minutesFrom } = clock(context);

  const [eventTypeId, title, slug, minutes, team, owner] = faker.helpers.arrayElement(eventTypes);
  const host = team === null ? owner : faker.helpers.arrayElement(teamPeople(team));
  // During the host's working hours.
  const start = at(
    people[host][2],
    daysAhead - Math.floor(index / perDay),
    faker.number.int({ min: 9, max: 16 }),
    faker.helpers.arrayElement([0, 30]),
  );
  const end = minutesFrom(start, minutes);
  const past = start < now;
  const status = faker.helpers.weightedArrayElement(
    (past ? bookingStatuses.past : bookingStatuses.future).map(([value, weight]) => ({
      value,
      weight,
    })),
  );
  const booked = minutesFrom(
    new Date(Math.min(start.getTime(), now.getTime())),
    -faker.number.int({ min: 60, max: 14 * 24 * 60 }),
  );
  const changed = status === "cancelled" || status === "rejected" || past;
  const updatedAt = changed
    ? new Date(Math.min(start.getTime() + minutes * 60_000, now.getTime()))
    : booked;

  const attendee = () => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    return {
      name: `${firstName} ${lastName}`,
      email: faker.internet
        .email({ firstName, lastName, provider: "northwind.example" })
        .toLowerCase(),
      timeZone: faker.helpers.arrayElement(["America/New_York", "Europe/London", "Asia/Singapore"]),
      language: "en",
      absent: past && status === "accepted" && faker.datatype.boolean({ probability: 0.06 }),
    };
  };
  const lead = attendee();
  const attendees = [
    lead,
    ...Array.from(
      {
        length: faker.helpers.weightedArrayElement([
          { value: 0, weight: 80 },
          { value: 1, weight: 15 },
          { value: 2, weight: 5 },
        ]),
      },
      attendee,
    ),
  ];
  const uid = faker.string.fromCharacters(base58, 22);
  const cancelled = status === "cancelled";
  const calVideo = faker.datatype.boolean({ probability: 0.4 });

  const rows: Rows = {
    bookings: [
      {
        uid,
        id: 9100000n + BigInt(index),
        title: `${title} between ${people[host][0]} and ${lead.name}`,
        description:
          faker.helpers.maybe(() => faker.lorem.sentence(), {
            probability: 0.4,
          }) ?? "",
        status,
        start,
        end,
        duration: minutes,
        eventType: { id: eventTypeId, slug },
        eventUuid: null,
        location: calVideo
          ? `https://app.cal.com/video/${uid}`
          : `https://meet.google.com/${faker.string.alpha({ length: 3, casing: "lower" })}-${faker.string.alpha({ length: 4, casing: "lower" })}-${faker.string.alpha({ length: 3, casing: "lower" })}`,
        absentHost: false,
        hosts: [
          {
            id: userId(host),
            name: people[host][0],
            email: emailOf(host),
            username: people[host][1],
            timeZone: people[host][2],
          },
        ],
        attendees,
        guests: [],
        cancellationReason: cancelled ? faker.helpers.arrayElement(cancellationReasons) : null,
        cancelledByEmail: cancelled ? lead.email : null,
        bookingFieldsResponses: JSON.stringify({
          name: lead.name,
          email: lead.email,
          notes: "",
        }),
        metadata: JSON.stringify({}),
        createdAt: booked,
        updatedAt,
        version: updatedAt,
      },
    ],
    routing_form_responses: [],
    event_registrations: [],
    booking_references: [
      {
        id: 5300000n + BigInt(index) * 2n,
        bookingUid: uid,
        type: "google_calendar",
        eventUid: faker.string.alphanumeric({ length: 26, casing: "lower" }),
        destinationCalendarId: emailOf(host),
        readAt: now,
      },
      {
        id: 5300001n + BigInt(index) * 2n,
        bookingUid: uid,
        type: calVideo ? "daily_video" : "google_meet_video",
        eventUid: calVideo ? uid : faker.string.alphanumeric({ length: 26, casing: "lower" }),
        destinationCalendarId: null,
        readAt: now,
      },
    ],
    video_sessions: [],
    video_recordings: [],
  };

  // A past Cal Video meeting has a session with the people who showed up.
  if (calVideo && past && status === "accepted" && end <= now) {
    const joined = [
      { userId: String(userId(host)), userName: people[host][0] },
      ...attendees
        .filter((guest) => !guest.absent)
        .map((guest) => ({ userId: null, userName: guest.name })),
    ];
    const opened = minutesFrom(start, faker.number.int({ min: -2, max: 3 }));
    const seconds = minutes * 60 - faker.number.int({ min: 0, max: 300 });
    rows.video_sessions.push({
      id: faker.string.uuid(),
      bookingUid: uid,
      room: uid,
      startTime: opened,
      duration: seconds,
      ongoing: false,
      maxParticipants: joined.length,
      participants: joined.map((person, order) => ({
        ...person,
        joinTime: minutesFrom(opened, order),
        duration: seconds - order * 60,
      })),
      readAt: now,
    });
    if (faker.datatype.boolean({ probability: 0.25 })) {
      rows.video_recordings.push({
        id: faker.string.uuid(),
        bookingUid: uid,
        roomName: uid,
        startTs: minutesFrom(opened, 1),
        status: "completed",
        duration: seconds - 60,
        maxParticipants: joined.length,
        error: null,
        readAt: now,
      });
    }
  }

  const form = routingForms.find((item) => item[2] === team);
  if (form !== undefined && faker.datatype.boolean({ probability: 0.5 })) {
    rows.routing_form_responses.push({
      id: 640000n + BigInt(index),
      formId: form[0],
      formFillerId: faker.string.uuid(),
      routedToBookingUid: uid,
      response: JSON.stringify({
        "company-size": {
          label: "Company size",
          value: faker.helpers.arrayElement(companySizes),
        },
        email: { label: "Work email", value: lead.email },
      }),
      createdAt: booked,
      readAt: now,
    });
  }

  if (faker.datatype.boolean({ probability: 0.15 })) {
    const [eventUuid] = faker.helpers.arrayElement(calEvents);
    rows.event_registrations.push({
      registrationId: faker.string.uuid(),
      eventUuid,
      name: lead.name,
      email: lead.email,
      status: faker.helpers.weightedArrayElement([
        { value: "CONFIRMED", weight: 85 },
        { value: "WAITLISTED", weight: 10 },
        { value: "CANCELLED", weight: 5 },
      ]),
      rsvpResponse: "YES",
      noShow: false,
      createdAt: daysAgo(faker.number.int({ min: 1, max: 30 })),
      readAt: now,
    });
  }

  return rows;
};
