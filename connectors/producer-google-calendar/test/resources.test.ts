import { assert, describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { TestClock } from "effect/testing";

import { expired, makeConnector } from "./helpers";

const now = Date.parse("2026-12-06T12:00:00.000Z");
const start = "2026-12-06T11:00:00.000Z";

const primary = { id: "ana@example.com", primary: true, accessRole: "owner" };
const team = { id: "team@group.calendar.google.com", accessRole: "writer" };
const holidays = { id: "en.indian#holiday@group.v.calendar.google.com", accessRole: "reader" };

const calendarList = { items: [primary, team, holidays] };

describe("events", () => {
  it.effect("deletes cancelled events, but keeps skipped dates of a live series", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource } = yield* makeConnector(
        ({ path }) =>
          path === "/users/me/calendarList"
            ? calendarList
            : {
                items: [
                  { id: "live", status: "confirmed", updated: "2026-12-01T10:00:00.000Z" },
                  { id: "live_20261201", status: "cancelled", recurringEventId: "live" },
                  { id: "gone", status: "cancelled" },
                  { id: "gone_20261201", status: "cancelled", recurringEventId: "gone" },
                ],
                nextSyncToken: "sync-1",
              },
        "primary",
      );
      const read = (name: string) =>
        Effect.gen(function* () {
          const changes = resource(name)?.changes;
          assert(changes !== undefined);
          const { rows } = yield* changes.fetch({ cursor: start });
          return rows.map(
            (row) =>
              `${row.id} ${row._af_deleted} ${"version" in row ? row.version.toISOString() : ""}`,
          );
        });

      // In event_instances a skipped date doesn't happen, so it is deleted too.
      expect({
        events: yield* read("events"),
        instances: yield* read("event_instances"),
      }).toMatchInlineSnapshot(`
        {
          "events": [
            "ana@example.com:live false 2026-12-01T10:00:00.000Z",
            "ana@example.com:live_20261201 false 2026-12-06T12:00:00.000Z",
            "ana@example.com:gone true 2026-12-06T12:00:00.000Z",
            "ana@example.com:gone_20261201 true 2026-12-06T12:00:00.000Z",
          ],
          "instances": [
            "ana@example.com:live false 2026-12-01T10:00:00.000Z",
            "ana@example.com:live_20261201 true 2026-12-06T12:00:00.000Z",
            "ana@example.com:gone true 2026-12-06T12:00:00.000Z",
            "ana@example.com:gone_20261201 true 2026-12-06T12:00:00.000Z",
          ],
        }
      `);
    }),
  );

  it.effect("reads one page of each calendar a run, then switches to the sync token", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(({ path, params }) => {
        if (path === "/users/me/calendarList") return calendarList;
        if (params.pageToken === undefined && params.syncToken === undefined) {
          return { items: [], nextPageToken: "page-2" };
        }
        return { items: [], nextSyncToken: `sync-${path.split("/")[2]}` };
      });
      const changes = resource("events")?.changes;
      assert(changes !== undefined);

      const first = yield* changes.fetch({ cursor: start });
      const second = yield* changes.fetch({ cursor: first.cursor });
      yield* changes.fetch({ cursor: second.cursor });

      expect({
        first: { cursor: first.cursor, hasMore: first.hasMore },
        second: { cursor: second.cursor, hasMore: second.hasMore },
        primaryCalls: (yield* calls)
          .filter(({ path }) => path === "/calendars/ana%40example.com/events")
          .map(({ params }) => params),
      }).toMatchInlineSnapshot(`
        {
          "first": {
            "cursor": "{"ana@example.com":{"pageToken":"page-2"},"team@group.calendar.google.com":{"pageToken":"page-2"},"en.indian#holiday@group.v.calendar.google.com":{"pageToken":"page-2"}}",
            "hasMore": true,
          },
          "primaryCalls": [
            {
              "maxResults": 2500,
              "showDeleted": true,
              "singleEvents": false,
            },
            {
              "maxResults": 2500,
              "pageToken": "page-2",
              "showDeleted": true,
              "singleEvents": false,
            },
            {
              "maxResults": 2500,
              "showDeleted": true,
              "singleEvents": false,
              "syncToken": "sync-ana%40example.com",
            },
          ],
          "second": {
            "cursor": "{"ana@example.com":{"syncToken":"sync-ana%40example.com"},"team@group.calendar.google.com":{"syncToken":"sync-team%40group.calendar.google.com"},"en.indian#holiday@group.v.calendar.google.com":{"syncToken":"sync-en.indian%23holiday%40group.v.calendar.google.com"}}",
            "hasMore": false,
          },
        }
      `);
    }),
  );

  it.effect("reads a calendar again when its sync token expired", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector(({ path, params }) => {
        if (path === "/users/me/calendarList") return calendarList;
        if (params.syncToken === "old") return expired;
        return { items: [{ id: "a", status: "confirmed" }], nextSyncToken: "new" };
      }, "primary");
      const changes = resource("events")?.changes;
      assert(changes !== undefined);

      const result = yield* changes.fetch({
        cursor: JSON.stringify({ "ana@example.com": { syncToken: "old" } }),
      });

      expect({ rows: result.rows.length, cursor: result.cursor }).toEqual({
        rows: 1,
        cursor: JSON.stringify({ "ana@example.com": { syncToken: "new" } }),
      });
    }),
  );
});

describe("calendars", () => {
  it.effect("sends changed calendars, and deletes ones that left the list", () =>
    Effect.gen(function* () {
      let list: ReadonlyArray<object> = [primary, team];
      const { resource } = yield* makeConnector(({ path }) =>
        path === "/users/me/calendarList" ? { items: list } : {},
      );
      const changes = resource("calendars")?.changes;
      assert(changes !== undefined);

      const first = yield* changes.fetch({ cursor: start });
      const unchanged = yield* changes.fetch({ cursor: first.cursor });
      list = [
        { ...primary, summaryOverride: "Me" },
        { ...team, deleted: true },
      ];
      const changed = yield* changes.fetch({ cursor: unchanged.cursor });

      expect({
        first: first.rows.map((row) => row.id),
        unchanged: unchanged.rows.length,
        changed: changed.rows.map((row) => `${row.id} ${row._af_deleted}`),
      }).toMatchInlineSnapshot(`
        {
          "changed": [
            "ana@example.com false",
            "team@group.calendar.google.com true",
          ],
          "first": [
            "ana@example.com",
            "team@group.calendar.google.com",
          ],
          "unchanged": 0,
        }
      `);
    }),
  );
});

describe("acl_rules", () => {
  it.effect("reads calendars the user owns, and deletes removed rules", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(({ path }) =>
        path === "/users/me/calendarList"
          ? calendarList
          : {
              items: [
                {
                  id: "user:bo@example.com",
                  scope: { type: "user", value: "bo@example.com" },
                  role: "reader",
                },
                {
                  id: "user:cy@example.com",
                  scope: { type: "user", value: "cy@example.com" },
                  role: "none",
                },
              ],
              nextSyncToken: "sync-1",
            },
      );
      const changes = resource("acl_rules")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: start });

      expect({
        paths: (yield* calls).map(({ path }) => path),
        rows: rows.map((row) => `${row.id} ${row._af_deleted}`),
      }).toMatchInlineSnapshot(`
        {
          "paths": [
            "/users/me/calendarList",
            "/calendars/ana%40example.com/acl",
          ],
          "rows": [
            "ana@example.com:user:bo@example.com false",
            "ana@example.com:user:cy@example.com true",
          ],
        }
      `);
    }),
  );
});
