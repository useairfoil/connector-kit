import type { Demo } from "@useairfoil/connector-kit";

import {
  calEvents,
  clock,
  emailOf,
  eventTypes,
  orgId,
  people,
  routingForms,
  scheduleId,
  type SetupRows,
  teamPeople,
  teams,
  userId,
} from "./shared";

const weekdays = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];

const tagIds = [
  "5b0e1f6a-2c3d-4e8f-9a1b-0c2d3e4f5a61",
  "5b0e1f6a-2c3d-4e8f-9a1b-0c2d3e4f5a62",
  "5b0e1f6a-2c3d-4e8f-9a1b-0c2d3e4f5a63",
] as const;
const tagNames = ["Customer", "Prospect", "Partner"] as const;

/** One organization with three teams. The API key's user is Maya, the owner. */
export const setupRows = (context: Demo.DemoContext): SetupRows => {
  const { faker, now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;

  const contacts = Array.from({ length: 15 }, (_, index) => {
    const name = faker.person.fullName();
    const tag = index % tagIds.length;
    return {
      id: faker.string.uuid(),
      type: "nonCalUser",
      name,
      email: faker.internet
        .email({ firstName: name.split(" ")[0], provider: "northwind.example" })
        .toLowerCase(),
      isFavorite: index < 3,
      tags: [{ id: tagIds[tag], name: tagNames[tag] }],
      readAt,
    };
  });

  return {
    users: people.map(([name, username, timeZone], person) => ({
      id: userId(person),
      uuid: faker.string.uuid(),
      username,
      name,
      email: emailOf(person),
      avatarUrl: null,
      bio: null,
      timeZone,
      weekStart: "Monday",
      timeFormat: 12,
      locale: "en",
      defaultScheduleId: scheduleId(person),
      organizationId: orgId,
      createdDate: daysAgo(400 - person * 20),
      readAt,
    })),
    teams: [
      {
        id: orgId,
        parentId: null,
        name: "Acme",
        slug: "acme",
        isOrganization: true,
        isPrivate: false,
        timeZone: "America/New_York",
        weekStart: "Monday",
        readAt,
      },
      ...teams.map(([id, name, slug]) => ({
        id,
        parentId: orgId,
        name,
        slug,
        isOrganization: false,
        isPrivate: false,
        timeZone: "America/New_York",
        weekStart: "Monday",
        readAt,
      })),
    ],
    team_memberships: people.flatMap(([name, username, , team], person) => {
      const user = { email: emailOf(person), name, username };
      const role = person === 0 ? "OWNER" : teamPeople(team)[0] === person ? "ADMIN" : "MEMBER";
      return [
        {
          id: 880100n + BigInt(person),
          userId: userId(person),
          teamId: orgId,
          accepted: true,
          role: person === 0 ? "OWNER" : "MEMBER",
          user,
          attributes: JSON.stringify([
            {
              id: "cm4region0000000000000001",
              name: "Region",
              type: "singleSelect",
              option: person < 4 ? "North America" : "EMEA",
            },
          ]),
          readAt,
        },
        {
          id: 880200n + BigInt(person),
          userId: userId(person),
          teamId: teams[team][0],
          accepted: true,
          role,
          user,
          readAt,
        },
      ];
    }),
    schedules: people.map(([, , timeZone], person) => ({
      id: scheduleId(person),
      ownerId: userId(person),
      name: "Working hours",
      timeZone,
      isDefault: true,
      availability: [{ days: weekdays, startTime: "09:00", endTime: "17:00" }],
      overrides:
        person % 4 === 0
          ? [
              {
                date: daysAgo(-10).toISOString().slice(0, 10),
                startTime: "12:00",
                endTime: "16:00",
              },
            ]
          : [],
      readAt,
    })),
    out_of_office: [1, 6, 9].map((person, index) => {
      const start = daysAgo(-7 - index * 5);
      return {
        id: 7301n + BigInt(index),
        uuid: faker.string.uuid(),
        userId: userId(person),
        toUserId: userId(person + 1),
        start,
        end: clock(context).minutesFrom(start, 60 * 24 * (3 + index)),
        notes: index === 0 ? "Family trip" : null,
        reason: ["vacation", "travel", "sick"][index],
        readAt,
      };
    }),
    event_types: eventTypes.map(([id, title, slug, minutes, team, owner, schedulingType]) => ({
      id,
      title,
      slug,
      description: `Book a ${minutes} minute ${title.toLowerCase()} with Acme.`,
      lengthInMinutes: minutes,
      hidden: false,
      price: 0,
      currency: "usd",
      locations: JSON.stringify([{ type: "integration", integration: "google-meet" }]),
      bookingFields: JSON.stringify([
        { type: "name", slug: "name", required: true },
        { type: "email", slug: "email", required: true },
        { type: "textarea", slug: "notes", required: false },
      ]),
      recurrence: null,
      metadata: JSON.stringify({}),
      scheduleId: null,
      ownerId: team === null ? userId(owner) : null,
      teamId: team === null ? null : teams[team][0],
      schedulingType,
      hosts:
        team === null
          ? undefined
          : teamPeople(team).map((person) => ({
              userId: userId(person),
              name: people[person][0],
              username: people[person][1],
            })),
      bookingUrl:
        team === null
          ? `https://cal.com/${people[owner][1]}/${slug}`
          : `https://cal.com/team/${teams[team][2]}/${slug}`,
      seatsPerTimeSlot: null,
      minimumBookingNotice: 120,
      beforeEventBuffer: 0,
      afterEventBuffer: 10,
      slotInterval: null,
      isInstantEvent: false,
      readAt,
    })),
    workflows: (
      [
        ["Reminder 24 hours before", "BEFORE_EVENT", "EMAIL_ATTENDEE", null],
        ["Reminder 1 hour before", "BEFORE_EVENT", "SMS_ATTENDEE", null],
        ["Thank you after the call", "AFTER_EVENT", "EMAIL_ATTENDEE", teams[0][0]],
        ["Notify host on new booking", "NEW_EVENT", "EMAIL_HOST", teams[1][0]],
      ] as const
    ).map(([name, trigger, action, teamId], index) => ({
      id: 31201n + BigInt(index),
      name,
      type: "event-type",
      userId: teamId === null ? userId(0) : null,
      teamId,
      activation: JSON.stringify({
        isActiveOnAllEventTypes: index > 1,
        activeOnEventTypeIds: [],
      }),
      trigger: JSON.stringify({
        type: trigger,
        offset: { value: index === 1 ? 1 : 24, unit: "hour" },
      }),
      steps: JSON.stringify([{ stepNumber: 1, action, template: "reminder" }]),
      createdAt: daysAgo(200 - index * 30),
      updatedAt: daysAgo(40 - index * 5),
      readAt,
    })),
    contacts,
    contact_tags: tagIds.map((id, tag) => ({
      id,
      name: tagNames[tag],
      contactCount: contacts.filter((contact) => contact.tags[0]?.id === id).length,
      readAt,
    })),
    calendars: [
      ["maya@acme.example", "Maya Chen", true, true],
      ["acme.example_holidays@group.v.calendar.google.com", "Holidays", false, false],
    ].map(([externalId, name, primary, destination]) => ({
      id: `918201:${externalId}`,
      credentialId: 918201n,
      integration: "google-calendar",
      externalId: String(externalId),
      name: String(name),
      email: emailOf(0),
      primary: Boolean(primary),
      readOnly: !primary,
      isSelected: true,
      isDestination: Boolean(destination),
      readAt,
    })),
    conferencing_apps: [
      {
        id: 918202n,
        type: "google_video",
        userId: userId(0),
        invalid: false,
        readAt,
      },
      {
        id: 918203n,
        type: "zoom_video",
        userId: userId(0),
        invalid: false,
        readAt,
      },
    ],
    events: calEvents.map(([uuid, title, slug, category, days]) => {
      const startTime = daysAgo(-days);
      return {
        uuid,
        slug,
        title,
        description: `${title}, hosted by Acme.`,
        status: "published",
        kind: "single",
        category,
        visibility: "PUBLIC",
        hidden: false,
        startTime,
        endTime: clock(context).minutesFrom(startTime, category === "conference" ? 480 : 90),
        timeZone: "America/New_York",
        publishedAt: daysAgo(Math.max(days, 0) + 30),
        cancelledAt: null,
        cancellationReason: null,
        locations: JSON.stringify([{ type: "address", address: "100 Main St, New York, NY" }]),
        registrationFields: JSON.stringify([{ type: "email", slug: "email", required: true }]),
        hosts: [{ userId: userId(0), name: people[0][0], username: people[0][1] }],
        capacity: category === "conference" ? 300 : 40,
        requiresApproval: false,
        waitlistEnabled: true,
        registrationOpensAt: null,
        registrationClosesAt: null,
        price: null,
        currency: null,
        coverImageUrl: null,
        // Conferences belong to the first team.
        userId: category === "conference" ? null : userId(0),
        teamId: category === "conference" ? teams[0][0] : null,
        readAt,
      };
    }),
    attributes: [
      {
        id: "cm4region0000000000000001",
        teamId: orgId,
        type: "SINGLE_SELECT",
        name: "Region",
        slug: "region",
        enabled: true,
        options: [
          {
            id: "cm4option0000000000000001",
            value: "North America",
            slug: "north-america",
          },
          { id: "cm4option0000000000000002", value: "EMEA", slug: "emea" },
          { id: "cm4option0000000000000003", value: "APAC", slug: "apac" },
        ],
        readAt,
      },
      {
        id: "cm4seniority00000000000001",
        teamId: orgId,
        type: "NUMBER",
        name: "Years of experience",
        slug: "years-of-experience",
        enabled: true,
        options: [],
        readAt,
      },
    ],
    routing_forms: routingForms.map(([id, name, team], index) => ({
      id,
      name,
      description: null,
      position: index,
      userId: userId(0),
      teamId: teams[team][0],
      disabled: false,
      fields: JSON.stringify([
        { id: "company-size", type: "select", label: "Company size" },
        { id: "email", type: "email", label: "Work email" },
      ]),
      routes: JSON.stringify([
        {
          action: {
            type: "eventTypeRedirectUrl",
            value: `team/${teams[team][2]}/${team === 0 ? "demo" : "support"}`,
          },
        },
      ]),
      settings: JSON.stringify({ emailOwnerOnSubmission: false }),
      createdAt: daysAgo(300 - index * 40),
      updatedAt: daysAgo(30),
      readAt,
    })),
    // Each event type was made by its owner, and some were changed since.
    event_type_history: eventTypes.flatMap(([id, title, , minutes, , owner], index) => {
      const actor = { type: "USER", displayName: people[owner][0], displayEmail: emailOf(owner) };
      const entry = (action: string, days: number, fields: ReadonlyArray<object>) => ({
        id: faker.string.uuid(),
        eventTypeId: id,
        action,
        type: action === "EVENT_TYPE_CREATED" ? "RECORD_CREATED" : "RECORD_MODIFIED",
        timestamp: daysAgo(days),
        source: "WEBAPP",
        actor,
        impersonatedBy: null,
        actionDisplayTitle: `${people[owner][0]} ${action === "EVENT_TYPE_CREATED" ? "created" : "modified"} the event type`,
        displayFields: JSON.stringify(fields),
        displayJson: null,
        hasError: false,
        readAt,
      });
      const created = entry("EVENT_TYPE_CREATED", 200 - index * 10, [
        { label: "Title", fieldValue: { type: "rawValue", value: title } },
      ]);
      return index % 2 === 0
        ? [
            created,
            entry("EVENT_TYPE_MODIFIED", 40 - index, [
              {
                label: "Duration",
                fieldValue: { type: "valueChange", oldValue: minutes + 15, newValue: minutes },
              },
            ]),
          ]
        : [created];
    }),
    webhooks: [
      {
        id: "3f6c1d2e-8a4b-4c5d-9e0f-1a2b3c4d5e61",
        userId: null,
        teamId: orgId,
        subscriberUrl: "https://hooks.acme.example/calcom/bookings",
        active: true,
        triggers: ["BOOKING_CREATED", "BOOKING_RESCHEDULED", "BOOKING_CANCELLED"],
        payloadTemplate: null,
        version: "2021-10-20",
        time: null,
        timeUnit: null,
        customHeaderNames: ["Authorization"],
        readAt,
      },
    ],
  };
};
