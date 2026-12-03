import { DateTime, Schema } from "effect";

// Search Console days are Pacific time days.
const zone = DateTime.zoneMakeNamedUnsafe("America/Los_Angeles");

export const Day = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/));

export const addDays = (day: string, days: number) =>
  DateTime.formatIsoDateUtc(DateTime.add(DateTime.makeUnsafe(day), { days }));

export const minDay = (a: string, b: string) => (a < b ? a : b);

export const dayOf = (time: DateTime.DateTime) =>
  DateTime.formatIsoDate(DateTime.setZone(time, zone));

/** Reports cover whole days, so the last day is the one before `time`. */
export const lastDay = (time: DateTime.DateTime) => addDays(dayOf(time), -1);
