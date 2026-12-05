import type { Demo } from "@useairfoil/connector-kit";

import { DateTime } from "effect";

import type { Calendar, ConferencingApp } from "../schemas/apps";
import type { OutOfOffice, Schedule } from "../schemas/availability";
import type { Booking } from "../schemas/bookings";
import type { Contact, ContactTag } from "../schemas/contacts";
import type { EventType, EventTypeHistory } from "../schemas/event-types";
import type { Event, EventRegistration } from "../schemas/events";
import type { Attribute, RoutingForm, RoutingFormResponse } from "../schemas/routing";
import type { Team, TeamMembership, User } from "../schemas/teams";
import type { BookingReference, VideoRecording, VideoSession } from "../schemas/video";
import type { Webhook } from "../schemas/webhooks";
import type { Workflow } from "../schemas/workflows";

const day = 24 * 60 * 60 * 1000;

export const clock = ({ now }: Demo.DemoContext) => ({
  daysAgo: (days: number) => new Date(now.getTime() - days * day),
  minutesFrom: (date: Date, minutes: number) => new Date(date.getTime() + minutes * 60 * 1000),
  /** A local time in `timeZone`, some days from today. */
  at: (timeZone: string, days: number, hour: number, minute: number) =>
    DateTime.toDateUtc(
      DateTime.setParts(DateTime.add(DateTime.makeZonedUnsafe(now, { timeZone }), { days }), {
        hour,
        minute,
        second: 0,
        millisecond: 0,
      }),
    ),
});

export const orgId = 50210n;

// [id, name, slug]
export const teams = [
  [50211n, "Sales", "sales"],
  [50212n, "Customer Success", "customer-success"],
  [50213n, "Recruiting", "recruiting"],
] as const;

// [name, username, time zone, team index]
export const people = [
  ["Maya Chen", "maya", "America/New_York", 0],
  ["Daniel Okafor", "daniel", "Europe/London", 0],
  ["Sofia Rossi", "sofia", "Europe/Rome", 0],
  ["Liam Walsh", "liam", "America/Chicago", 0],
  ["Priya Natarajan", "priya", "Asia/Kolkata", 1],
  ["Jonas Berg", "jonas", "Europe/Berlin", 1],
  ["Hana Sato", "hana", "Asia/Tokyo", 1],
  ["Carlos Mendes", "carlos", "America/Sao_Paulo", 1],
  ["Grace Kim", "grace", "America/Los_Angeles", 2],
  ["Tom Becker", "tom", "Europe/Berlin", 2],
  ["Amara Diallo", "amara", "Europe/Paris", 2],
  ["Ethan Brooks", "ethan", "America/Denver", 2],
] as const;

export const userId = (person: number) => 1302001n + BigInt(person);
export const scheduleId = (person: number) => 402100n + BigInt(person);
export const emailOf = (person: number) => `${people[person][1]}@acme.example`;

/** [id, title, slug, minutes, team index or null for personal, owner person, scheduling type] */
export const eventTypes = [
  [1427701n, "30 min meeting", "30min", 30, null, 0, null],
  [1427702n, "15 min intro call", "intro", 15, null, 0, null],
  [1427703n, "Product demo", "demo", 45, 0, 0, "roundRobin"],
  [1427704n, "Pricing call", "pricing", 30, 0, 1, "roundRobin"],
  [1427705n, "Onboarding kickoff", "onboarding", 60, 1, 4, "collective"],
  [1427706n, "Support session", "support", 30, 1, 5, "roundRobin"],
  [1427707n, "Quarterly business review", "qbr", 60, 1, 6, "collective"],
  [1427708n, "Phone screen", "phone-screen", 30, 2, 8, "roundRobin"],
  [1427709n, "Technical interview", "technical-interview", 60, 2, 9, "collective"],
  [1427710n, "Coffee chat", "coffee", 20, null, 8, null],
] as const;

export const teamPeople = (team: number) =>
  people.flatMap((person, index) => (person[3] === team ? [index] : []));

// [uuid, title, slug, category, days from now]
export const calEvents = [
  [
    "0193a1c2-7d4e-7f10-9a2b-3c4d5e6f7081",
    "Acme Customer Summit",
    "acme-summit-2027",
    "conference",
    21,
  ],
  [
    "0193a1c2-7d4e-7f10-9a2b-3c4d5e6f7082",
    "Founders breakfast",
    "founders-breakfast",
    "meetup",
    -3,
  ],
  ["0193a1c2-7d4e-7f10-9a2b-3c4d5e6f7083", "Product launch webinar", "launch-webinar", "meetup", 6],
] as const;

export const routingForms = [
  ["7c1f0a52-3e8d-4b6a-9f21-5d8e0c4b7a13", "Sales inquiry", 0],
  ["7c1f0a52-3e8d-4b6a-9f21-5d8e0c4b7a14", "Support triage", 1],
] as const;

export const companySizes = ["1-10", "11-50", "51-200", "201-1000", "1000+"] as const;

export const bookingStatuses = {
  past: [
    ["accepted", 83],
    ["cancelled", 14],
    ["rejected", 3],
  ],
  future: [
    ["accepted", 80],
    ["pending", 10],
    ["cancelled", 10],
  ],
} as const;

export const cancellationReasons = [
  "Something came up, I'll rebook next week.",
  "We picked another time with the team.",
  "No longer needed.",
] as const;

export type SetupRows = {
  readonly users: Array<User>;
  readonly teams: Array<Team>;
  readonly team_memberships: Array<TeamMembership>;
  readonly schedules: Array<Schedule>;
  readonly out_of_office: Array<OutOfOffice>;
  readonly event_types: Array<EventType>;
  readonly workflows: Array<Workflow>;
  readonly contacts: Array<Contact>;
  readonly contact_tags: Array<ContactTag>;
  readonly calendars: Array<Calendar>;
  readonly conferencing_apps: Array<ConferencingApp>;
  readonly events: Array<Event>;
  readonly attributes: Array<Attribute>;
  readonly routing_forms: Array<RoutingForm>;
  readonly event_type_history: Array<EventTypeHistory>;
  readonly webhooks: Array<Webhook>;
};

export type Rows = {
  readonly bookings: Array<Booking>;
  readonly routing_form_responses: Array<RoutingFormResponse>;
  readonly event_registrations: Array<EventRegistration>;
  readonly booking_references: Array<BookingReference>;
  readonly video_sessions: Array<VideoSession>;
  readonly video_recordings: Array<VideoRecording>;
};
