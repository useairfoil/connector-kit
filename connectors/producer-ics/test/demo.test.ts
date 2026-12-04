import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { CalendarSchema } from "../src/schemas/calendars";
import { EventSchema } from "../src/schemas/events";

const now = new Date("2026-10-01T00:00:00.000Z");

// Each row counts as a byte, so 1 byte writes one chunk of 3 calendars.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);

  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });

  yield* Demo.run(demo, { bytes: 1, seed: 42, now, groupsPerChunk: 3 }).pipe(Effect.provide(layer));

  return yield* Ref.get(written);
});

const rowsOf = <S extends Schema.Top>(
  written: ReadonlyArray<Ingestor.IngestOptions>,
  resource: string,
  schema: S,
) =>
  Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
    written.filter((item) => item.resource === resource).flatMap((item) => item.batch.rows),
  );

describe("ics demo", () => {
  it.effect("writes calendars with events that point to them", () =>
    Effect.gen(function* () {
      const written = yield* generate;
      const calendars = rowsOf(written, "calendars", CalendarSchema);
      const events = rowsOf(written, "events", EventSchema);
      const calendarIds = new Set(calendars.map((calendar) => calendar.id));
      const masters = new Set(
        events.filter((event) => event.recurrenceRule).map((event) => event.id),
      );

      expect(calendars.length).toBe(3);
      expect(new Set(events.map((event) => event.id)).size).toBe(events.length);
      expect(events.filter((event) => !calendarIds.has(event.calendarId))).toEqual([]);
      expect(
        events.filter(
          (event) =>
            event.recurrenceId !== undefined && !masters.has(`${event.calendarId}:${event.uid}`),
        ),
      ).toEqual([]);
      expect(events.every((event) => event.end >= event.start)).toBe(true);
      const override = events.find((event) => event.recurrenceId && event.status === "CONFIRMED");
      expect({
        perCalendar: events.length / calendars.length,
        cancelled: events.filter((event) => event.status === "CANCELLED").length,
        allDay: events.filter((event) => event.allDay).length,
        calendar: calendars[0],
        override: {
          id: override?.id,
          recurrenceId: override?.recurrenceId,
          start: override?.start,
          attendees: override?.attendees.length,
        },
      }).toMatchInlineSnapshot(`
        {
          "allDay": 12,
          "calendar": {
            "color": "#039BE5",
            "description": "Work calendar of Maya Chen.",
            "host": "calendar.google.com",
            "id": "38eac6d76310d53d",
            "name": "Maya Chen (work)",
            "productId": "-//Google Inc//Google Calendar 70.9054//EN",
            "readAt": 2026-10-01T00:00:00.000Z,
            "timeZone": "America/New_York",
          },
          "cancelled": 9,
          "override": {
            "attendees": 5,
            "id": "38eac6d76310d53d:dyql552vlp0yt766aifam5adgs@google.com:2026-04-29T14:00:00.000Z",
            "recurrenceId": 2026-04-29T14:00:00.000Z,
            "start": 2026-04-29T15:00:00.000Z,
          },
          "perCalendar": 40,
        }
      `);
    }),
  );
});
