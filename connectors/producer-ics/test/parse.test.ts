import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { parseCalendarUrls } from "../src/client/client";
import { parseCalendar } from "../src/client/parse";
import { source, team } from "./helpers";

describe("parseCalendar", () => {
  it.effect("reads times, overrides, attendees and the calendar", () =>
    Effect.gen(function* () {
      const parsed = yield* parseCalendar(source, team);

      expect(parsed.calendar).toMatchInlineSnapshot(`
        {
          "color": undefined,
          "description": undefined,
          "host": "calendar.google.com",
          "id": "0123456789abcdef",
          "name": "Team",
          "productId": "-//Google Inc//Google Calendar 70.9054//EN",
          "timeZone": "Europe/Berlin",
        }
      `);
      expect(parsed.skipped).toBe(1);
      expect(
        parsed.events.map(({ id, start, end, allDay, timeZone, recurrenceId }) => ({
          id,
          recurrenceId,
          start,
          end,
          allDay,
          timeZone,
        })),
      ).toMatchInlineSnapshot(`
        [
          {
            "allDay": false,
            "end": 2026-10-05T14:30:00.000Z,
            "id": "0123456789abcdef:2k1v7c0q9rj8e4m6n3b5x1z0aa@google.com",
            "recurrenceId": undefined,
            "start": 2026-10-05T14:00:00.000Z,
            "timeZone": "America/New_York",
          },
          {
            "allDay": false,
            "end": 2026-11-03T16:30:00.000Z,
            "id": "0123456789abcdef:2k1v7c0q9rj8e4m6n3b5x1z0aa@google.com:2026-11-02T15:00:00.000Z",
            "recurrenceId": 2026-11-02T15:00:00.000Z,
            "start": 2026-11-03T16:00:00.000Z,
            "timeZone": "America/New_York",
          },
          {
            "allDay": true,
            "end": 2026-12-27T00:00:00.000Z,
            "id": "0123456789abcdef:7f3a9c2e1b@google.com",
            "recurrenceId": undefined,
            "start": 2026-12-24T00:00:00.000Z,
            "timeZone": undefined,
          },
          {
            "allDay": false,
            "end": 2026-11-10T15:30:00.000Z,
            "id": "0123456789abcdef:floating-1@example.com",
            "recurrenceId": undefined,
            "start": 2026-11-10T14:00:00.000Z,
            "timeZone": undefined,
          },
        ]
      `);
      const [master] = parsed.events;
      expect({
        organizer: master?.organizer,
        attendees: master?.attendees,
        exceptionDates: master?.exceptionDates,
        recurrenceRule: master?.recurrenceRule,
      }).toMatchInlineSnapshot(`
        {
          "attendees": [
            {
              "email": "maya.chen@acme.example",
              "name": "Maya Chen",
              "role": "REQ-PARTICIPANT",
              "rsvp": true,
              "status": "ACCEPTED",
              "type": "INDIVIDUAL",
            },
            {
              "email": "daniel.okafor@acme.example",
              "name": "daniel.okafor@acme.example",
              "role": "REQ-PARTICIPANT",
              "rsvp": true,
              "status": "NEEDS-ACTION",
              "type": "INDIVIDUAL",
            },
          ],
          "exceptionDates": [
            2026-10-12T14:00:00.000Z,
          ],
          "organizer": {
            "email": "maya.chen@acme.example",
            "name": "Maya Chen",
          },
          "recurrenceRule": "FREQ=WEEKLY;BYDAY=MO",
        }
      `);
    }),
  );

  it.effect("gives the same drafts when the feed lists events in another order", () =>
    Effect.gen(function* () {
      const events = team.match(/BEGIN:VEVENT[\s\S]*?END:VEVENT\r?\n/g) ?? [];
      const reordered = team.replace(events.join(""), events.toReversed().join(""));
      expect(reordered).not.toBe(team);

      expect(yield* parseCalendar(source, reordered)).toEqual(yield* parseCalendar(source, team));
    }),
  );
});

describe("parseCalendarUrls", () => {
  it.effect("turns webcal into https, drops duplicates, and hides bad URLs", () =>
    Effect.gen(function* () {
      const calendars = yield* parseCalendarUrls(
        "webcal://p52-caldav.icloud.com/published/2/abc\n, https://P52-CALDAV.icloud.com/published/2/abc,\nhttps://outlook.office365.com/owa/calendar/x/reachcalendar.ics",
      );
      expect(calendars.map(({ id, host }) => ({ id, host }))).toMatchInlineSnapshot(`
        [
          {
            "host": "p52-caldav.icloud.com",
            "id": "481919cd65707797",
          },
          {
            "host": "outlook.office365.com",
            "id": "33447a5e1002b3f1",
          },
        ]
      `);

      const error = yield* parseCalendarUrls(
        "https://ok.example/a.ics,http://secret.example/token",
      ).pipe(Effect.flip);
      expect(error.message).toMatchInlineSnapshot(
        `"Calendar URL 2 is not a valid https or webcal URL"`,
      );
    }),
  );
});
