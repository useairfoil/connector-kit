import { describe, expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";

import type { SqlRequest } from "../src/client/client";

import { demo } from "../src/demo";
import { DatabuddyConnector, manifest } from "../src/index";
import { tableSchemas } from "../src/tables";
import { customEventRow, eventRow, sqlResponse } from "./fixtures/responses";
import { type FakeQueries, connectorLayer, makeFakeClient, plain } from "./helpers";

const now = Date.parse("2026-10-20T12:00:00.000Z");
const cutoff = "2026-10-20T11:00:00.000Z";

type ResourceName = (typeof manifest.resources)[number]["name"];

const getResource = (
  name: ResourceName,
  fake: FakeQueries,
  config: Readonly<Record<string, string>> = {},
) =>
  Effect.gen(function* () {
    yield* TestClock.setTime(now);
    const { client, requests } = yield* makeFakeClient(fake);
    const connector = yield* DatabuddyConnector.DatabuddyConnector.pipe(
      Effect.provide(connectorLayer(client, config)),
    );
    const resource = yield* Effect.fromOption(
      Option.fromNullishOr(connector.resources.find((item) => item.name === name)),
    );
    return {
      check: resource.check,
      backfill: yield* Effect.fromOption(Option.fromNullishOr(resource.backfill)),
      changes: yield* Effect.fromOption(Option.fromNullishOr(resource.changes)),
      requests,
    };
  });

const isFirst = (request: SqlRequest) => request.sql.includes("minOrNull");
const first = (time: string | null) =>
  sqlResponse([{ first: time === null ? null : String(Date.parse(time)) }]);

describe("resources", () => {
  it.effect("matches the manifest and the table schemas", () =>
    Effect.gen(function* () {
      const { client } = yield* makeFakeClient(() => sqlResponse([]));
      const connector = yield* DatabuddyConnector.DatabuddyConnector.pipe(
        Effect.provide(connectorLayer(client)),
      );

      expect(connector.resources.map((item) => item.name)).toEqual(
        manifest.resources.map((item) => item.name),
      );
      expect(Object.keys(tableSchemas)).toEqual(manifest.resources.map((item) => item.name));
      const demoTables = [...demo.setup.tables, ...demo.group.tables];
      expect(demoTables.map((table) => table.name).toSorted()).toEqual(
        Object.keys(tableSchemas).toSorted(),
      );
      for (const table of demoTables) {
        const resource = connector.resources.find((item) => item.name === table.name);
        expect(table.rowSchema).toBe(resource?.rowSchema);
        expect(table.version).toBe(resource?.version);
      }
    }),
  );

  it.effect("selects every column with a row hash, and decodes the rows", () =>
    Effect.gen(function* () {
      const sql: Array<string> = [];
      const { backfill } = yield* getResource(
        "events",
        (_name, request) => {
          sql.push(request.sql);
          return isFirst(request)
            ? first("2026-10-19T08:00:00.000Z")
            : sqlResponse([eventRow("2026-10-19T08:00:00.000Z", "13654296186212342103")]);
        },
        { DATABUDDY_START_DATE: "2026-10-19" },
      );
      const { rows } = yield* backfill.fetch({ cutoff });

      expect({ sql, rows: plain(rows) }).toMatchInlineSnapshot(`
        {
          "rows": [
            {
              "anonymous_id": "anon_4c0f3e9a-8f0b-4f6e-a1d2-6b5c9e2f7a10",
              "browser_name": "Chrome",
              "city": "Berlin",
              "country": "Germany",
              "device_type": "desktop",
              "event_name": "screen_view",
              "groups": {
                "company": "org_12",
              },
              "id": "13654296186212342103",
              "os_name": "macOS",
              "path": "/pricing",
              "profile_id": null,
              "property_keys": [],
              "referrer": "https://www.google.com/",
              "region": "Berlin",
              "scroll_depth": 80,
              "session_id": "sess_9b2e7d14-3c5a-4a8f-b6e1-2f0d8c7a5e93",
              "time_on_page": 42.5,
              "utm_campaign": null,
              "utm_content": null,
              "utm_medium": null,
              "utm_source": null,
              "utm_term": null,
              "version": "2026-10-19T08:00:00.000Z",
              "website_id": "6f1c2a9e-3b7d-4e58-9a0c-2d4f8b1e7c35",
            },
          ],
          "sql": [
            "SELECT toUnixTimestamp64Milli(minOrNull(time)) AS first
        FROM analytics.events
        WHERE time >= fromUnixTimestamp64Milli({start:Int64}, 'UTC') AND time < fromUnixTimestamp64Milli({end:Int64}, 'UTC')",
            "SELECT client_id AS website_id, toUnixTimestamp64Milli(time) AS version,
        event_name, anonymous_id, session_id, profile_id, path, referrer, browser_name, os_name, device_type, country, region, city, utm_source, utm_medium, utm_campaign, utm_term, utm_content, time_on_page, scroll_depth, property_keys, groups,
        sipHash64(tuple(client_id, time, event_name, anonymous_id, session_id, profile_id, path, referrer, browser_name, os_name, device_type, country, region, city, utm_source, utm_medium, utm_campaign, utm_term, utm_content, time_on_page, scroll_depth)) AS row_id
        FROM analytics.events
        WHERE time >= fromUnixTimestamp64Milli({start:Int64}, 'UTC') AND time < fromUnixTimestamp64Milli({end:Int64}, 'UTC')
        ORDER BY time, row_id",
          ],
        }
      `);
    }),
  );

  it.effect("backfills a day at a time from the first row, paging after the last row", () =>
    Effect.gen(function* () {
      const { backfill, requests } = yield* getResource("events", (_name, request) => {
        if (isFirst(request)) return first("2026-10-18T22:00:00.000Z");
        // The first day has two pages.
        return request.params.afterId === undefined &&
          request.params.start === Date.parse("2026-10-18T22:00:00.000Z")
          ? sqlResponse(
              [
                eventRow("2026-10-18T22:00:00.000Z", "100"),
                eventRow("2026-10-19T03:00:00.000Z", "200"),
              ],
              true,
            )
          : sqlResponse([eventRow("2026-10-19T04:00:00.000Z", "300")]);
      });
      const pages: Array<unknown> = [];
      let pageCursor: string | undefined;
      for (;;) {
        const page = yield* backfill.fetch({ cutoff, ...(pageCursor ? { pageCursor } : {}) });
        pages.push([page.rows.length, page.hasMore]);
        if (!page.hasMore) break;
        pageCursor = String(page.nextPageCursor);
      }

      expect({ pages, requests: yield* requests }).toMatchInlineSnapshot(`
        {
          "pages": [
            [
              2,
              true,
            ],
            [
              1,
              true,
            ],
            [
              1,
              false,
            ],
          ],
          "requests": [
            "events first 1970-01-01T00:00:00.000Z to 2026-10-20T11:00:00.000Z",
            "events page of 10000 2026-10-18T22:00:00.000Z to 2026-10-19T22:00:00.000Z",
            "events page of 10000 2026-10-18T22:00:00.000Z to 2026-10-19T22:00:00.000Z after 2026-10-19T03:00:00.000Z 200",
            "events page of 10000 2026-10-19T22:00:00.000Z to 2026-10-20T11:00:00.000Z",
          ],
        }
      `);
    }),
  );

  it.effect("backfills nothing from an empty table", () =>
    Effect.gen(function* () {
      const { backfill, requests } = yield* getResource("web_vitals", () => first(null));
      const page = yield* backfill.fetch({ cutoff });
      expect({ page, requests: yield* requests }).toMatchInlineSnapshot(`
        {
          "page": {
            "hasMore": false,
            "rows": [],
          },
          "requests": [
            "web_vitals first 1970-01-01T00:00:00.000Z to 2026-10-20T11:00:00.000Z",
          ],
        }
      `);
    }),
  );

  it.effect("reads changes again from the lookback, and catches up a day at a time", () =>
    Effect.gen(function* () {
      const { changes, requests } = yield* getResource(
        "custom_events",
        // The first window has two pages.
        (_name, request) =>
          request.params.afterId === undefined &&
          request.params.start === Date.parse("2026-10-20T08:00:00.000Z")
            ? sqlResponse([customEventRow("2026-10-20T10:00:00.000Z", "100")], true)
            : sqlResponse([]),
        { DATABUDDY_LOOKBACK_HOURS: "3" },
      );
      const run = (cursor: string) =>
        Effect.gen(function* () {
          const result = yield* changes.fetch({ cursor });
          return { cursor: result.cursor, hasMore: result.hasMore };
        });

      const firstPage = yield* run(cutoff);
      const secondPage = yield* run(String(firstPage.cursor));
      const afterDowntime = yield* run(
        JSON.stringify({ through: Date.parse("2026-10-17T12:00:00.000Z") }),
      );

      expect({ firstPage, secondPage, afterDowntime, requests: yield* requests })
        .toMatchInlineSnapshot(`
        {
          "afterDowntime": {
            "cursor": "{"through":1792324800000}",
            "hasMore": true,
          },
          "firstPage": {
            "cursor": "{"through":1792494000000,"pending":{"start":1792483200000,"end":1792497600000,"after":{"time":1792490400000,"id":"100"}}}",
            "hasMore": true,
          },
          "requests": [
            "custom_events page of 10000 2026-10-20T08:00:00.000Z to 2026-10-20T12:00:00.000Z",
            "custom_events page of 10000 2026-10-20T08:00:00.000Z to 2026-10-20T12:00:00.000Z after 2026-10-20T10:00:00.000Z 100",
            "custom_events page of 10000 2026-10-17T09:00:00.000Z to 2026-10-18T12:00:00.000Z",
          ],
          "secondPage": {
            "cursor": "{"through":1792497600000}",
            "hasMore": false,
          },
        }
      `);
    }),
  );

  it.effect("reads the full website list on every run", () =>
    Effect.gen(function* () {
      const { backfill, changes } = yield* getResource("websites", () => sqlResponse([]));
      const page = yield* backfill.fetch({ cutoff });
      const changed = yield* changes.fetch({ cursor: cutoff });
      expect({ rows: page.rows, cursor: changed.cursor }).toMatchInlineSnapshot(`
        {
          "cursor": "2026-10-20T12:00:00.000Z",
          "rows": [
            {
              "created_at": 2025-11-04T09:12:44.512Z,
              "domain": "acme.example.com",
              "id": "6f1c2a9e-3b7d-4e58-9a0c-2d4f8b1e7c35",
              "is_public": false,
              "name": "Acme",
              "version": 2026-10-20T12:00:00.000Z,
            },
          ],
        }
      `);
    }),
  );
});
