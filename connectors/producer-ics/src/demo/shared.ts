import type { Demo } from "@useairfoil/connector-kit";

import { DateTime } from "effect";

import type { Calendar } from "../schemas/calendars";
import type { Event } from "../schemas/events";

export const feeds = [
  ["calendar.google.com", "-//Google Inc//Google Calendar 70.9054//EN", "America/New_York"],
  ["outlook.office365.com", "Microsoft Exchange Server 2010", "Europe/London"],
  [
    "p52-caldav.icloud.com",
    "-//Apple Inc.//iCloud Web Calendar 2617B10//EN",
    "America/Los_Angeles",
  ],
] as const;

export const people = [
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

export const rooms = [
  ["Room 4B", "c_188a2f0b3e4d@resource.calendar.google.com"],
  ["Board room", "c_18829c7d61f2@resource.calendar.google.com"],
] as const;

export const meetings = [
  ["Design review", 60, true],
  ["Quarterly planning", 120, false],
  ["Customer call: Northwind", 45, true],
  ["Interview: Backend engineer", 60, true],
  ["Sprint retro", 60, true],
  ["Lunch with Grace", 60, false],
  ["Roadmap sync", 30, true],
  ["Security training", 90, true],
  ["Budget review", 45, false],
  ["Demo day prep", 30, true],
] as const;

export const allDayEvents = [
  ["Out of office", 3],
  ["Company offsite", 2],
  ["Conference: KubeCon", 3],
  ["Public holiday", 1],
] as const;

export const partStats = [
  "ACCEPTED",
  "ACCEPTED",
  "ACCEPTED",
  "TENTATIVE",
  "DECLINED",
  "NEEDS-ACTION",
] as const;

export const clock = ({ now }: Demo.DemoContext, timeZone: string) => {
  const today = DateTime.makeZonedUnsafe(now, { timeZone });
  return {
    at: (days: number, hour: number, minute = 0) =>
      DateTime.toDateUtc(
        DateTime.setParts(DateTime.add(today, { days }), {
          hour,
          minute,
          second: 0,
          millisecond: 0,
        }),
      ),
    date: (days: number) =>
      DateTime.toDateUtc(DateTime.startOf(DateTime.add(DateTime.makeUnsafe(now), { days }), "day")),
    daysAgo: (days: number) =>
      DateTime.toDateUtc(DateTime.subtract(DateTime.makeUnsafe(now), { days })),
  };
};

export const later = (date: Date, amount: Partial<DateTime.DateTime.PartsForMath>) =>
  DateTime.toDateUtc(DateTime.add(DateTime.makeUnsafe(date), amount));

export type Rows = {
  readonly calendars: Array<Calendar>;
  readonly events: Array<Event>;
};
