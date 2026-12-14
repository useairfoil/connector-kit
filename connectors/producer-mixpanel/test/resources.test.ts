import { describe, expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";

import { type Call, makeConnector } from "./helpers";

const event = (time: number, id: string) => ({
  event: "Sign Up",
  properties: { time, distinct_id: "user_1", $insert_id: id, mp_processing_time_ms: time + 500 },
});

const exportCall = (call: Call) =>
  call.method === "export"
    ? [call.params.from_date, call.params.where ?? "whole day"].join(" ")
    : call.request.path;

describe("events", () => {
  it.effect("halves a window that hits the export limit, then keeps that size", () =>
    Effect.gen(function* () {
      const busy = Array.from({ length: 100_000 }, (_, index) => event(0, `x${index}`));
      // Dec 1 has too many events for any window over 6 hours.
      const hours = (where: unknown) => {
        const [from, to] = [...String(where).matchAll(/datetime\("([^"]+)"\)/g)].map((match) =>
          Date.parse(`${match[1]}Z`),
        );
        return from === undefined || to === undefined ? 24 : (to - from) / 3_600_000;
      };
      const { resource, calls } = yield* makeConnector(
        (call) =>
          call.method !== "export"
            ? []
            : call.params.from_date === "2026-12-01" && hours(call.params.where) > 6
              ? busy
              : [event(Date.parse(`${call.params.from_date}T03:00:00Z`), "a")],
        { startDate: Option.some("2026-12-01") },
      );
      const backfill = resource("events")?.backfill;
      const pages = [];
      let pageCursor: string | undefined;
      for (let page = 0; backfill !== undefined && page < 10; page++) {
        const result = yield* backfill.fetch({
          cutoff: "2026-12-02T12:00:00.000Z",
          ...(pageCursor === undefined ? {} : { pageCursor }),
        });
        pages.push(result.rows.length);
        if (!result.hasMore) break;
        pageCursor = String(result.nextPageCursor);
      }

      expect(pages).toEqual([0, 0, 1, 1, 1, 1, 1]);
      expect((yield* calls).map(exportCall)).toMatchInlineSnapshot(`
        [
          "2026-12-01 whole day",
          "2026-12-01 event["$time"] >= datetime("2026-12-01T00:00:00") and event["$time"] < datetime("2026-12-01T12:00:00")",
          "2026-12-01 event["$time"] >= datetime("2026-12-01T00:00:00") and event["$time"] < datetime("2026-12-01T06:00:00")",
          "2026-12-01 event["$time"] >= datetime("2026-12-01T06:00:00") and event["$time"] < datetime("2026-12-01T12:00:00")",
          "2026-12-01 event["$time"] >= datetime("2026-12-01T12:00:00") and event["$time"] < datetime("2026-12-01T18:00:00")",
          "2026-12-01 event["$time"] >= datetime("2026-12-01T18:00:00") and event["$time"] < datetime("2026-12-02T00:00:00")",
          "2026-12-02 whole day",
        ]
      `);
    }),
  );

  it.effect("reads from the last run's day each hour, and the lookback days once a day", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(() => [], { lookbackDays: 2 });
      const changes = resource("events")?.changes;
      const run = (cursor: string) =>
        Effect.gen(function* () {
          let next = cursor;
          for (let fetch = 0; changes !== undefined && fetch < 10; fetch++) {
            const result = yield* changes.fetch({ cursor: next });
            next = String(result.cursor);
            if (!result.hasMore) break;
          }
          return next;
        });

      yield* TestClock.setTime(Date.parse("2026-12-03T10:00:00Z"));
      const first = yield* run("2026-12-03T09:00:00.000Z");
      yield* TestClock.setTime(Date.parse("2026-12-04T10:00:00Z"));
      yield* run(first);

      expect((yield* calls).map(exportCall)).toMatchInlineSnapshot(`
        [
          "2026-12-03 whole day",
          "2026-12-02 whole day",
          "2026-12-03 whole day",
          "2026-12-04 whole day",
        ]
      `);
    }),
  );
});

describe("cohort members", () => {
  it.effect("pages through each cohort, and every row of a pass shares readAt", () =>
    Effect.gen(function* () {
      const cohort = (id: number) => ({
        id,
        name: `Cohort ${id}`,
        description: "",
        count: 2,
        is_visible: 1,
        created: "2026-11-01 10:00:00",
      });
      const member = (id: string) => ({ $distinct_id: id, $properties: {} });
      // Cohort 7 has a full page, then an empty one. Cohort 8 has a short page.
      const pages: Record<string, unknown> = {
        '{"id":7} 0': { page: 0, page_size: 1, session_id: "s7", results: [member("a")] },
        '{"id":7} 1': { page: 1, page_size: 1, session_id: "s7", results: [] },
        '{"id":8} 0': { page: 0, page_size: 2, session_id: "s8", results: [member("b")] },
      };
      const { resource } = yield* makeConnector((call) =>
        call.method === "json" && call.request.path === "/cohorts/list"
          ? [cohort(7), cohort(8)]
          : call.method === "json"
            ? pages[`${call.request.form?.filter_by_cohort} ${call.request.form?.page}`]
            : [],
      );
      const changes = resource("cohort_members")?.changes;
      const rows = [];
      let cursor = "2026-12-01T00:00:00.000Z";
      for (let fetch = 0; changes !== undefined && fetch < 10; fetch++) {
        const result = yield* changes.fetch({ cursor });
        rows.push(...result.rows);
        cursor = String(result.cursor);
        if (!result.hasMore) break;
      }

      expect(rows.map((row) => ("id" in row ? row.id : undefined))).toEqual(["7:a", "8:b"]);
      expect(new Set(rows.map((row) => ("readAt" in row ? String(row.readAt) : ""))).size).toBe(1);
      expect(cursor).toBe("{}");
    }),
  );
});
