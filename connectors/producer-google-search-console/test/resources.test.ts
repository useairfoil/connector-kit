import { describe, expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";

import { demo } from "../src/demo";
import { manifest, SearchConsoleConnector } from "../src/index";
import { tableSchemas } from "../src/tables";
import { queryResponse } from "./fixtures/responses";
import { type FakeQueries, connectorLayer, makeFakeClient, plain } from "./helpers";

// 10:00 on 2026-10-20 in Los Angeles, so yesterday there is 2026-10-19.
const now = Date.parse("2026-10-20T17:00:00.000Z");
// 22:00 on 2026-10-15 in Los Angeles, though 2026-10-16 in UTC.
const cutoff = "2026-10-16T05:00:00.000Z";

type ResourceName = (typeof manifest.resources)[number]["name"];

const getResource = (
  name: ResourceName,
  fake: FakeQueries,
  config: Readonly<Record<string, string>> = {},
) =>
  Effect.gen(function* () {
    yield* TestClock.setTime(now);
    const { client, requests } = yield* makeFakeClient(fake);
    const connector = yield* SearchConsoleConnector.SearchConsoleConnector.pipe(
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

const empty: FakeQueries = () => queryResponse([]);

describe("resources", () => {
  it.effect("matches the manifest and the table schemas", () =>
    Effect.gen(function* () {
      const { client } = yield* makeFakeClient(empty);
      const connector = yield* SearchConsoleConnector.SearchConsoleConnector.pipe(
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

  it.effect("turns query rows into typed rows keyed by site, day, type, and dimensions", () =>
    Effect.gen(function* () {
      const { backfill } = yield* getResource(
        "queries",
        () =>
          queryResponse([
            [
              "trail running shoes",
              "https://www.example.com/shoes/trail",
              "usa",
              "MOBILE",
              14,
              412,
              0.0339805825242718,
              6.75,
            ],
          ]),
        { GSC_START_DATE: "2026-10-14" },
      );
      const { rows } = yield* backfill.fetch({ cutoff });

      expect(plain(rows)).toMatchInlineSnapshot(`
        [
          {
            "clicks": "14n",
            "country": "usa",
            "ctr": 0.0339805825242718,
            "date": "2026-10-14",
            "device": "MOBILE",
            "id": "["sc-domain:example.com","2026-10-14","web","trail running shoes","https://www.example.com/shoes/trail","usa","MOBILE"]",
            "impressions": "412n",
            "page": "https://www.example.com/shoes/trail",
            "position": 6.75,
            "query": "trail running shoes",
            "search_type": "web",
            "site_url": "sc-domain:example.com",
            "version": "2026-10-20T17:00:00.000Z",
          },
        ]
      `);
    }),
  );

  it.effect("reads each search type of a day, pages through full pages, then the next day", () =>
    Effect.gen(function* () {
      const { backfill, requests } = yield* getResource(
        "queries",
        // The first web page is full, so there is a second one.
        (_name, request) =>
          request.type === "web" && request.startRow === 0
            ? queryResponse(
                Array.from(
                  { length: request.rowLimit },
                  (_, index) =>
                    [
                      `q${index}`,
                      "https://www.example.com/",
                      "usa",
                      "DESKTOP",
                      1,
                      10,
                      0.1,
                      3,
                    ] as const,
                ),
              )
            : queryResponse([]),
        { GSC_START_DATE: "2026-10-13" },
      );
      const cursors: Array<unknown> = [];
      let pageCursor: string | undefined;
      for (;;) {
        const page = yield* backfill.fetch({ cutoff, ...(pageCursor ? { pageCursor } : {}) });
        cursors.push(page.rows.length);
        if (!page.hasMore) break;
        pageCursor = String(page.nextPageCursor);
      }

      expect({ rowsPerPage: cursors, requests: yield* requests }).toMatchInlineSnapshot(`
        {
          "requests": [
            "queries 2026-10-13 web +0",
            "queries 2026-10-13 web +25000",
            "queries 2026-10-13 image +0",
            "queries 2026-10-13 video +0",
            "queries 2026-10-13 news +0",
            "queries 2026-10-14 web +0",
            "queries 2026-10-14 web +25000",
            "queries 2026-10-14 image +0",
            "queries 2026-10-14 video +0",
            "queries 2026-10-14 news +0",
          ],
          "rowsPerPage": [
            25000,
            0,
            0,
            0,
            0,
            25000,
            0,
            0,
            0,
            0,
          ],
        }
      `);
    }),
  );

  it.effect("reads Discover without device or position, which the API doesn't have", () =>
    Effect.gen(function* () {
      const asked: Array<string> = [];
      const { backfill } = yield* getResource(
        "pages",
        (_name, request) => {
          asked.push(`${request.type}: ${request.dimensions.join(",")}`);
          return request.type === "discover"
            ? {
                rows: [
                  { keys: ["https://www.example.com/"], clicks: 3, impressions: 90, ctr: 0.0333 },
                ],
              }
            : queryResponse([]);
        },
        { GSC_START_DATE: "2026-10-14" },
      );
      let rows: ReadonlyArray<unknown> = [];
      let pageCursor: string | undefined;
      for (;;) {
        const page = yield* backfill.fetch({ cutoff, ...(pageCursor ? { pageCursor } : {}) });
        rows = [...rows, ...page.rows];
        if (!page.hasMore) break;
        pageCursor = String(page.nextPageCursor);
      }

      expect({ asked, rows: plain(rows) }).toMatchInlineSnapshot(`
        {
          "asked": [
            "web: page,device",
            "image: page,device",
            "video: page,device",
            "news: page,device",
            "discover: page",
            "googleNews: page,device",
            "webMultimodal: page,device",
          ],
          "rows": [
            {
              "clicks": "3n",
              "ctr": 0.0333,
              "date": "2026-10-14",
              "id": "["sc-domain:example.com","2026-10-14","discover","https://www.example.com/"]",
              "impressions": "90n",
              "page": "https://www.example.com/",
              "search_type": "discover",
              "site_url": "sc-domain:example.com",
              "version": "2026-10-20T17:00:00.000Z",
            },
          ],
        }
      `);
    }),
  );

  it.effect("reads the lookback window again, and catches up after downtime", () =>
    Effect.gen(function* () {
      const { changes, requests } = yield* getResource("search_appearance", empty, {
        GSC_LOOKBACK_DAYS: "2",
      });
      const run = (first: string) =>
        Effect.gen(function* () {
          let cursor = first;
          let calls = 0;
          for (;;) {
            const result = yield* changes.fetch({ cursor });
            cursor = String(result.cursor);
            calls += 1;
            if (result.hasMore !== true) return { calls, cursor };
          }
        });

      const afterBackfill = yield* run(cutoff);
      const next = yield* run(JSON.stringify({ through: "2026-10-19" }));
      const days = new Set((yield* requests).map((request) => request.split(" ")[1]));

      // Backfill read up to 2026-10-14. 5 days, then 2 days, 7 types each.
      expect({ afterBackfill, next, days: [...days] }).toMatchInlineSnapshot(`
        {
          "afterBackfill": {
            "calls": 35,
            "cursor": "{"through":"2026-10-19"}",
          },
          "days": [
            "2026-10-15",
            "2026-10-16",
            "2026-10-17",
            "2026-10-18",
            "2026-10-19",
          ],
          "next": {
            "calls": 14,
            "cursor": "{"through":"2026-10-19"}",
          },
        }
      `);
    }),
  );

  it.effect("inspects pages under the site seen in search, 20 at a time, once a day", () =>
    Effect.gen(function* () {
      // 25 pages in clicks order, as the API sends them, and one outside the site.
      const urls = Array.from({ length: 25 }, (_, index) => `https://www.example.com/p${index}`);
      const { backfill, changes, check, requests } = yield* getResource(
        "url_inspections",
        (_name, request) =>
          queryResponse(
            request.dimensions[0] === "page"
              ? [...urls.toReversed(), "https://example.org/"].map(
                  (url) => [url, 1, 10, 0.1, 4] as const,
                )
              : [],
          ),
      );
      yield* check;
      const checkRequests = yield* requests;

      const first = yield* backfill.fetch({ cutoff });
      const second = yield* backfill.fetch({ cutoff, pageCursor: first.nextPageCursor });
      const run = (cursor: string) =>
        Effect.gen(function* () {
          const pages: Array<unknown> = [];
          let next = cursor;
          for (;;) {
            const page = yield* changes.fetch({ cursor: next });
            pages.push([page.rows.length, page.cursor]);
            next = String(page.cursor);
            if (page.hasMore !== true) return pages;
          }
        });

      expect({
        checkRequests,
        backfill: [first.rows.length, first.nextPageCursor, second.rows.length, second.hasMore],
        // Today in Los Angeles is 2026-10-20.
        cutoffDay: yield* run("2026-10-20T08:00:00.000Z"),
        doneToday: yield* run(JSON.stringify({ doneOn: "2026-10-20" })),
        newDay: yield* run(JSON.stringify({ doneOn: "2026-10-19" })),
        row: plain(first.rows[0]),
      }).toMatchInlineSnapshot(`
        {
          "backfill": [
            20,
            20,
            5,
            false,
          ],
          "checkRequests": [
            "url_inspections 2026-09-20 web +0",
          ],
          "cutoffDay": [
            [
              0,
              "{"doneOn":"2026-10-20"}",
            ],
          ],
          "doneToday": [
            [
              0,
              "{"doneOn":"2026-10-20"}",
            ],
          ],
          "newDay": [
            [
              20,
              "{"offset":20,"doneOn":"2026-10-19"}",
            ],
            [
              5,
              "{"doneOn":"2026-10-20"}",
            ],
          ],
          "row": {
            "id": "["sc-domain:example.com","https://www.example.com/p0"]",
            "index_status_result": {
              "coverage_state": "Submitted and indexed",
              "crawled_as": "MOBILE",
              "google_canonical": "https://www.example.com/p0",
              "indexing_state": "INDEXING_ALLOWED",
              "last_crawl_time": "2026-10-18T06:41:12.000Z",
              "page_fetch_state": "SUCCESSFUL",
              "referring_urls": [
                "https://www.example.com/",
              ],
              "robots_txt_state": "ALLOWED",
              "sitemap": [
                "https://www.example.com/sitemap.xml",
              ],
              "user_canonical": "https://www.example.com/p0",
              "verdict": "PASS",
            },
            "inspection_result_link": "https://search.google.com/search-console/inspect?resource_id=sc-domain:example.com&id=https%3A%2F%2Fwww.example.com%2Fp0",
            "rich_results_result": {
              "detected_items": [
                {
                  "items": [
                    {
                      "issues": [
                        {
                          "issue_message": "Missing field "review"",
                          "severity": "WARNING",
                        },
                      ],
                      "name": "Trail running shoes",
                    },
                  ],
                  "rich_result_type": "Product snippets",
                },
              ],
              "verdict": "PASS",
            },
            "site_url": "sc-domain:example.com",
            "url": "https://www.example.com/p0",
            "version": "2026-10-20T17:00:00.000Z",
          },
        }
      `);
    }),
  );

  it.effect("reads every sitemap as a full row", () =>
    Effect.gen(function* () {
      const { backfill } = yield* getResource("sitemaps", empty);
      const page = yield* backfill.fetch({ cutoff });

      expect(plain(page.rows)).toMatchInlineSnapshot(`
        [
          {
            "contents": [
              {
                "submitted": "184n",
                "type": "web",
              },
            ],
            "errors": "0n",
            "id": "["sc-domain:example.com","https://www.example.com/sitemap.xml"]",
            "is_pending": false,
            "is_sitemaps_index": true,
            "last_downloaded": "2026-10-18T22:40:05.371Z",
            "last_submitted": "2026-04-02T09:12:44.103Z",
            "path": "https://www.example.com/sitemap.xml",
            "site_url": "sc-domain:example.com",
            "type": "sitemap",
            "version": "2026-10-20T17:00:00.000Z",
            "warnings": "0n",
          },
          {
            "errors": "1n",
            "id": "["sc-domain:example.com","https://www.example.com/feed.xml"]",
            "is_pending": true,
            "is_sitemaps_index": false,
            "last_submitted": "2026-10-19T08:00:00.000Z",
            "path": "https://www.example.com/feed.xml",
            "site_url": "sc-domain:example.com",
            "type": "rssFeed",
            "version": "2026-10-20T17:00:00.000Z",
            "warnings": "0n",
          },
        ]
      `);
    }),
  );
});
