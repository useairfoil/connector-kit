import { assert, describe, expect, it } from "@effect/vitest";
import { Effect, Exit, Option } from "effect";
import { TestClock } from "effect/testing";

import {
  booking,
  connectedCalendars,
  event,
  eventType,
  historyEntry,
  membership,
  registration,
  routingForm,
  routingFormResponse,
  schedule,
  team,
} from "./fixtures";
import { forbidden, makeConnector } from "./helpers";

const now = Date.parse("2026-12-05T12:00:00.000Z");

describe("bookings", () => {
  it.effect("backfills by created time with the API cursor", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(() => ({
        items: [booking],
        nextCursor: Option.some("next"),
      }));
      const backfill = resource("bookings")?.backfill;
      assert(backfill !== undefined);

      const page = yield* backfill.fetch({ cutoff: "2026-12-01T00:00:00.000Z" });

      // The spec example has a null `updatedAt`.
      expect(page.rows[0]).toMatchObject({
        uid: "booking_uid_123",
        id: 123n,
        version: new Date("2024-08-13T15:30:00Z"),
      });
      expect({ next: page.nextPageCursor, hasMore: page.hasMore, calls: yield* calls })
        .toMatchInlineSnapshot(`
          {
            "calls": [
              {
                "method": "page",
                "path": "/v2/bookings",
                "request": {
                  "cursor": {
                    "_id": "Option",
                    "_tag": "None",
                  },
                  "params": {
                    "beforeCreatedAt": "2026-12-01T00:00:00.000Z",
                    "limit": 100,
                  },
                  "version": "2026-05-01",
                },
              },
            ],
            "hasMore": true,
            "next": "next",
          }
        `);
    }),
  );

  it.effect("reads changes from 5 minutes before the cursor", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource, calls } = yield* makeConnector(() => [
        { ...booking, status: "cancelled", updatedAt: "2026-12-05T11:58:00.000Z" },
      ]);
      const changes = resource("bookings")?.changes;
      assert(changes !== undefined);

      const result = yield* changes.fetch({ cursor: "2026-12-05T11:55:00.000Z" });

      expect(result.rows[0]).toMatchObject({
        status: "cancelled",
        version: new Date("2026-12-05T11:58:00.000Z"),
      });
      expect(result.cursor).toBe("2026-12-05T12:00:00.000Z");
      expect((yield* calls)[0]?.request).toMatchInlineSnapshot(`
        {
          "paging": {
            "kind": "cursor",
            "size": 100,
          },
          "params": {
            "afterUpdatedAt": "2026-12-05T11:50:00.000Z",
          },
          "version": "2026-05-01",
        }
      `);
    }),
  );
});

describe("snapshot tables", () => {
  it.effect("send every row with one readAt, then nothing until the list changes", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      let schedules = [schedule];
      const { resource } = yield* makeConnector(() => schedules);
      const changes = resource("schedules")?.changes;
      assert(changes !== undefined);
      const read = changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      const first = yield* read;
      const unchanged = yield* read;
      schedules = [schedule, { ...schedule, id: 255, isDefault: false }];
      const changed = yield* read;

      expect(first.rows).toMatchObject([{ id: 254n, readAt: new Date(now) }]);
      expect(unchanged.rows).toEqual([]);
      expect(changed.rows.map((row) => "readAt" in row && row.readAt)).toEqual([
        new Date(now),
        new Date(now),
      ]);
    }),
  );

  it.effect("skips teams whose memberships the user can't read", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector((call) => {
        if (call.path === "/v2/teams") return [team, { ...team, id: 8, name: "Support" }];
        return call.path === "/v2/teams/7/memberships" ? forbidden : [membership];
      });
      const changes = resource("team_memberships")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(rows).toMatchObject([{ id: 31n, teamId: 8n, role: "MEMBER" }]);
    }),
  );

  it.effect("splits calendars by account and marks where bookings go", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector(() => connectedCalendars);
      const changes = resource("calendars")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(
        rows.map((row) => "isDestination" in row && [row.id, row.isSelected, row.isDestination]),
      ).toEqual([
        ["11:jane100@example.com", true, true],
        ["11:en.usa#holiday@group.v.calendar.google.com", false, false],
      ]);
    }),
  );

  it.effect("reads team events once each, and guests of every event", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector((call) => {
        if (call.path === "/v2/teams") return [team];
        if (call.path === "/v2/events") return [event("own"), event("cohosted")];
        if (call.path === "/v2/teams/7/events") return [event("cohosted"), event("team")];
        return [registration];
      });
      const changes = resource("event_registrations")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(rows.map((row) => "eventUuid" in row && row.eventUuid)).toEqual([
        "own",
        "cohosted",
        "team",
      ]);
      expect((yield* calls).map((call) => call.path)).toEqual([
        "/v2/events",
        "/v2/teams",
        "/v2/teams/7/events",
        "/v2/events/own/bookings",
        "/v2/events/cohosted/bookings",
        "/v2/events/team/bookings",
      ]);
    }),
  );
});

describe("organization scope", () => {
  it.effect("fails organization tables with user scope", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector(() => []);

      const exit = yield* Effect.exit(resource("attributes")?.check ?? Effect.void);

      assert(Exit.isFailure(exit));
      expect(String(exit.cause)).toContain("CALCOM_SCOPE=organization");
    }),
  );

  it.effect("reads the organization ID once from /v2/me", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(
        (call) => (call.path === "/v2/me" ? { organizationId: 99 } : [schedule]),
        "organization",
      );
      const changes = resource("schedules")?.changes;
      assert(changes !== undefined);

      yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });
      yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect((yield* calls).map((call) => call.path)).toEqual([
        "/v2/me",
        "/v2/organizations/99/schedules",
        "/v2/organizations/99/schedules",
      ]);
    }),
  );

  it.effect("backfills routing form responses one form per page", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource, calls } = yield* makeConnector((call) => {
        if (call.path === "/v2/me") return { organizationId: 99 };
        if (call.path === "/v2/organizations/99/routing-forms")
          return [routingForm("a"), routingForm("b")];
        return [routingFormResponse(1, call.path.includes("/a/") ? "a" : "b")];
      }, "organization");
      const backfill = resource("routing_form_responses")?.backfill;
      assert(backfill !== undefined);
      const cutoff = "2026-12-01T00:00:00.000Z";

      const first = yield* backfill.fetch({ cutoff });
      const second = yield* backfill.fetch({ cutoff, pageCursor: first.nextPageCursor });

      expect([first, second]).toMatchObject([
        { rows: [{ formId: "a" }], hasMore: true },
        { rows: [{ formId: "b" }], hasMore: false },
      ]);
      expect(
        (yield* calls).find((call) => call.path.endsWith("/a/responses"))?.request.params,
      ).toEqual({ beforeCreatedAt: cutoff });
    }),
  );
});

describe("tables read per booking", () => {
  it.effect("reads video sessions only for past Cal Video meetings", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const calVideo = (uid: string, status: string) => ({
        ...booking,
        uid,
        status,
        location: `https://app.cal.com/video/${uid}`,
      });
      const { resource, calls } = yield* makeConnector((call) =>
        call.path === "/v2/bookings"
          ? [calVideo("met", "accepted"), calVideo("off", "cancelled"), { ...booking, uid: "zoom" }]
          : [
              {
                id: "s1",
                room: "met",
                startTime: 1764928800,
                duration: 1800,
                ongoing: false,
                maxParticipants: 2,
                participants: [
                  { userId: null, userName: "John Doe", joinTime: 1764928860, duration: 1700 },
                ],
              },
            ],
      );
      const changes = resource("video_sessions")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(rows).toMatchObject([
        { id: "s1", bookingUid: "met", startTime: new Date("2025-12-05T10:00:00.000Z") },
      ]);
      expect((yield* calls).map(({ path, request }) => [path, request.params, request.perMinute]))
        .toMatchInlineSnapshot(`
          [
            [
              "/v2/bookings",
              {
                "afterStart": "2026-12-05T05:00:00.000Z",
                "beforeEnd": "2026-12-05T12:00:00.000Z",
              },
              undefined,
            ],
            [
              "/v2/bookings/met/conferencing-sessions",
              undefined,
              60,
            ],
          ]
        `);
    }),
  );

  it.effect("keeps webhook header names, not the secret or header values", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector(() => [
        {
          id: "3f6c1d2e-8a4b-4c5d-9e0f-1a2b3c4d5e61",
          userId: 478,
          subscriberUrl: "https://example.com/hook",
          active: true,
          triggers: ["BOOKING_CREATED"],
          version: "2021-10-20",
          secret: "whsec_123",
          customHeaders: [{ name: "Authorization", value: "Bearer abc" }],
        },
      ]);
      const changes = resource("webhooks")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(rows).toMatchObject([{ customHeaderNames: ["Authorization"] }]);
      expect(rows[0]).not.toHaveProperty("secret");
      expect(rows[0]).not.toHaveProperty("customHeaders");
    }),
  );

  it.effect("skips history of event types the user can't read", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector((call) => {
        if (call.path === "/v2/event-types") return [eventType(1), eventType(2)];
        if (call.path === "/v2/teams") return [];
        return call.path === "/v2/event-types/1/history" ? forbidden : [historyEntry];
      });
      const changes = resource("event_type_history")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(rows).toMatchObject([{ id: historyEntry.id, eventTypeId: 2n }]);
    }),
  );
});
