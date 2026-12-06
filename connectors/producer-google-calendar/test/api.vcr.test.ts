import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { CalendarSchema, EventSchema, GoogleCalendarConnector } from "../src/index";

// Record with GOOGLE_CALENDAR_CLIENT_ID, GOOGLE_CALENDAR_CLIENT_SECRET and
// GOOGLE_CALENDAR_REFRESH_TOKEN in `.env`: delete the cassette, set `now` to
// the recording time, run `pnpm test:ci test/api.vcr.test.ts`, then replace
// the account's email with tester@example.com and replay with an empty env.
const replaying = existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url));
const canRun = replaying || process.env.GOOGLE_CALENDAR_REFRESH_TOKEN !== undefined;

// Replay ignores `.env`, so real credentials there can't call the live API.
const configLayer = ConfigProvider.layer(
  ConfigProvider.fromUnknown({ GOOGLE_CALENDAR_IDS: "primary" }).pipe(
    ConfigProvider.orElse(
      replaying
        ? ConfigProvider.fromUnknown({
            GOOGLE_CALENDAR_CLIENT_ID: "client-id.apps.googleusercontent.com",
            GOOGLE_CALENDAR_CLIENT_SECRET: "client-secret",
            GOOGLE_CALENDAR_REFRESH_TOKEN: "refresh-token",
          })
        : ConfigProvider.fromEnv(),
    ),
  ),
);

const oauthKeys = ["client_id", "client_secret", "refresh_token"];

const connectorLayer = GoogleCalendarConnector.layerConfig(
  GoogleCalendarConnector.GoogleCalendarConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-google-calendar",
      redact: {
        requestBodyReplacements: Object.fromEntries(oauthKeys.map((key) => [key, "redacted"])),
        responseBodyReplacements: {
          access_token: "google-access-token-placeholder",
          // The link encodes the calendar ID, which is the account's email.
          htmlLink: "https://www.google.com/calendar/event?eid=redacted",
        },
      },
      matchIgnore: { requestBodyKeys: oauthKeys },
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(configLayer),
);

const now = Date.parse("2026-12-06T13:00:00.000Z");

// Rows must match the table: no extra columns.
const encodeRows = <S extends Schema.Top>(schema: S, rows: ReadonlyArray<object>) =>
  Effect.forEach(rows, (row) =>
    Schema.encodeUnknownEffect(schema)(row, { onExcessProperty: "error" }),
  );

describe.skipIf(!canRun)("Google Calendar API (vcr)", () => {
  it.effect(
    "checks, reads every resource, then reads nothing new",
    () =>
      Effect.gen(function* () {
        yield* TestClock.setTime(now);
        const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
        const connector = yield* GoogleCalendarConnector.GoogleCalendarConnector.pipe(
          Effect.provide(built),
        );
        const check = yield* ConnectorApp.check(
          GoogleCalendarConnector.GoogleCalendarConnector,
          built,
          { resources: connector.resources.map((resource) => resource.name) },
        );

        const counts: Record<string, string> = {};
        const read: Record<string, ReadonlyArray<object>> = {};
        for (const resource of connector.resources) {
          if (resource.changes === undefined) continue;
          const rows: Array<object> = [];
          let cursor: string | number | Date = new Date(now - 3_600_000).toISOString();
          while (true) {
            const page: {
              readonly rows: ReadonlyArray<object>;
              readonly cursor: string | number | Date;
              readonly hasMore?: boolean;
            } = yield* resource.changes.fetch({ cursor });
            yield* encodeRows(resource.rowSchema, page.rows);
            rows.push(...page.rows);
            cursor = page.cursor;
            if (page.hasMore !== true) break;
          }
          const again = yield* resource.changes.fetch({ cursor });
          read[resource.name] = rows;
          counts[resource.name] = `${rows.length} read, then ${again.rows.length}`;
        }

        const rowsOf = <S extends Schema.Top>(name: string, schema: S) =>
          Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(read[name]);
        const events = rowsOf("events", EventSchema);
        const [calendar] = rowsOf("calendars", CalendarSchema);
        // Leaves out empty fields, to keep the snapshot short.
        const defined = (row: object | undefined) =>
          row && Object.fromEntries(Object.entries(row).filter(([, value]) => value !== undefined));
        const allDay = events.find((row) => row.allDay === true);
        const deleted = events.find((row) => row._af_deleted);
        const skipped = events.find((row) => row.recurringEventId && row.status === "cancelled");
        expect({
          check,
          counts,
          calendar: { ...defined(calendar), eventLabels: calendar?.eventLabels?.length },
          meeting: defined(events.find((row) => row.conference !== undefined)),
          allDay: allDay && { start: allDay.start, end: allDay.end },
          deleted: deleted && { summary: deleted.summary, status: deleted.status },
          skippedDate: skipped && {
            status: skipped.status,
            originalStartTime: skipped.originalStartTime,
            deleted: skipped._af_deleted,
          },
          aclRules: read.acl_rules,
          settings: read.settings?.length,
        }).toMatchInlineSnapshot(`
          {
            "aclRules": [
              {
                "_af_deleted": false,
                "calendarId": "tester@example.com",
                "id": "tester@example.com:user:tester@example.com",
                "readAt": 2026-12-06T13:00:00.000Z,
                "role": "owner",
                "ruleId": "user:tester@example.com",
                "scopeType": "user",
                "scopeValue": "tester@example.com",
              },
            ],
            "allDay": {
              "end": 2026-12-12T00:00:00.000Z,
              "start": 2026-12-11T00:00:00.000Z,
            },
            "calendar": {
              "_af_deleted": false,
              "accessRole": "owner",
              "backgroundColor": "#9fe1e7",
              "colorId": "14",
              "conferenceSolutionTypes": [
                "hangoutsMeet",
              ],
              "defaultReminders": [
                {
                  "method": "popup",
                  "minutes": 30,
                },
              ],
              "eventLabels": 24,
              "foregroundColor": "#000000",
              "id": "tester@example.com",
              "notificationTypes": [
                "eventCreation",
                "eventChange",
                "eventCancellation",
                "eventResponse",
              ],
              "primary": true,
              "readAt": 2026-12-06T13:00:00.000Z,
              "selected": true,
              "summary": "tester@example.com",
              "timeZone": "Asia/Kolkata",
            },
            "check": {
              "acl_rules": {
                "_tag": "ok",
              },
              "calendars": {
                "_tag": "ok",
              },
              "colors": {
                "_tag": "ok",
              },
              "event_instances": {
                "_tag": "ok",
              },
              "events": {
                "_tag": "ok",
              },
              "settings": {
                "_tag": "ok",
              },
            },
            "counts": {
              "acl_rules": "1 read, then 0",
              "calendars": "1 read, then 0",
              "colors": "35 read, then 35",
              "event_instances": "743 read, then 0",
              "events": "7 read, then 0",
              "settings": "13 read, then 0",
            },
            "deleted": {
              "status": "cancelled",
              "summary": "Dropped meeting",
            },
            "meeting": {
              "_af_deleted": false,
              "allDay": false,
              "attendees": [
                {
                  "displayName": "Ana Silva",
                  "email": "ana@example.com",
                  "responseStatus": "needsAction",
                },
                {
                  "displayName": "Ben Okafor",
                  "email": "ben@example.com",
                  "optional": true,
                  "responseStatus": "needsAction",
                },
              ],
              "calendarId": "tester@example.com",
              "conference": {
                "entryPoints": [
                  {
                    "label": "meet.google.com/wed-wkwt-yjt",
                    "type": "video",
                    "uri": "https://meet.google.com/wed-wkwt-yjt",
                  },
                ],
                "id": "wed-wkwt-yjt",
                "notes": undefined,
                "solutionName": "Google Meet",
                "solutionType": "hangoutsMeet",
              },
              "created": 2026-12-06T12:19:24.000Z,
              "creator": {
                "email": "tester@example.com",
                "self": true,
              },
              "description": "<b>Agenda</b>: roadmap",
              "end": 2026-12-03T06:30:00.000Z,
              "endTimeZone": "Asia/Kolkata",
              "eventId": "2h89ispvtg4obu8vn1bgdm75pc",
              "eventType": "default",
              "hangoutLink": "https://meet.google.com/wed-wkwt-yjt",
              "htmlLink": "https://www.google.com/calendar/event?eid=redacted",
              "iCalUid": "2h89ispvtg4obu8vn1bgdm75pc@google.com",
              "id": "tester@example.com:2h89ispvtg4obu8vn1bgdm75pc",
              "location": "Room 4",
              "organizer": {
                "email": "tester@example.com",
                "self": true,
              },
              "privateProperties": Map {
                "source" => "seed",
              },
              "reminders": {
                "overrides": [
                  {
                    "method": "popup",
                    "minutes": 15,
                  },
                ],
                "useDefault": false,
              },
              "sequence": 0n,
              "sharedProperties": Map {
                "project" => "atlas",
              },
              "start": 2026-12-03T05:30:00.000Z,
              "startTimeZone": "Asia/Kolkata",
              "status": "confirmed",
              "summary": "Quarterly planning",
              "updated": 2026-12-06T12:19:25.583Z,
              "version": 2026-12-06T12:19:25.583Z,
            },
            "settings": 13,
            "skippedDate": {
              "deleted": false,
              "originalStartTime": 2026-12-06T04:30:00.000Z,
              "status": "cancelled",
            },
          }
        `);
      }),
    30_000,
  );
});
