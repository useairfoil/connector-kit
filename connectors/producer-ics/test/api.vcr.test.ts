import { NodeServices } from "@effect/platform-node";
import { assert, describe, expect, it } from "@effect/vitest";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";

import { IcsConnector } from "../src/index";

// Google's public US holidays feed. It needs no credentials, so the URL isn't
// secret here. To record again, delete the cassette and run
// `pnpm test:ci test/api.vcr.test.ts`.
const holidays =
  "https://calendar.google.com/calendar/ical/en.usa%23holiday%40group.v.calendar.google.com/public/basic.ics";

const connectorLayer = IcsConnector.layerConfig(IcsConnector.IcsConfigDef.config).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-ics",
      redact: { responseHeaders: ["set-cookie"] },
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(ConfigProvider.layer(ConfigProvider.fromUnknown({ ICS_CALENDAR_URLS: holidays }))),
);

const now = Date.parse("2026-12-04T11:00:00.000Z");

describe("iCalendar feed (vcr)", () => {
  it.effect("checks and reads both tables from one download", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
      const connector = yield* IcsConnector.IcsConnector.pipe(Effect.provide(built));
      const check = yield* ConnectorApp.check(IcsConnector.IcsConnector, built, {
        resources: connector.resources.map((resource) => resource.name),
      });
      assert(connector.changes !== undefined);
      const { rows } = yield* connector.changes.fetch({
        cursor: "2026-12-04T10:00:00.000Z",
        selected: new Set(["calendars", "events"]),
      });

      expect({
        check,
        events: rows.events?.length,
        calendar: rows.calendars?.[0],
        event: rows.events?.find(
          (event) => "summary" in event && event.summary === "Independence Day",
        ),
      }).toMatchInlineSnapshot(`
        {
          "calendar": {
            "color": undefined,
            "description": "Holidays and Observances in United States",
            "host": "calendar.google.com",
            "id": "09aa4d05982c553f",
            "name": "Holidays in United States",
            "productId": "-//Google Inc//Google Calendar 70.9054//EN",
            "readAt": 2026-12-04T11:00:00.000Z,
            "timeZone": "UTC",
          },
          "check": {
            "calendars": {
              "_tag": "ok",
            },
            "events": {
              "_tag": "ok",
            },
          },
          "event": {
            "allDay": true,
            "attendees": [],
            "calendarId": "09aa4d05982c553f",
            "categories": [],
            "classification": "PUBLIC",
            "createdAt": 2024-06-03T10:13:47.000Z,
            "description": "Public holiday",
            "end": 2021-07-05T00:00:00.000Z,
            "exceptionDates": [],
            "id": "09aa4d05982c553f:20210704_8ppug3k807srgjh1rr5h2go8ro@google.com",
            "lastModifiedAt": 2024-06-03T10:13:47.000Z,
            "location": undefined,
            "organizer": undefined,
            "readAt": 2026-12-04T11:00:00.000Z,
            "recurrenceDates": [],
            "recurrenceId": undefined,
            "recurrenceRule": undefined,
            "sequence": 0n,
            "start": 2021-07-04T00:00:00.000Z,
            "status": "CONFIRMED",
            "summary": "Independence Day",
            "timeZone": undefined,
            "transparency": "TRANSPARENT",
            "uid": "20210704_8ppug3k807srgjh1rr5h2go8ro@google.com",
            "url": undefined,
          },
          "events": 317,
        }
      `);
    }),
  );
});
