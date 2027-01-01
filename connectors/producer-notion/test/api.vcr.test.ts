import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { existsSync } from "node:fs";

import { NotionClient, NotionConnector } from "../src/index";
import { NotionConnectionConfigDef } from "../src/manifest";
import { makeBlocks, makeComments } from "../src/resources/content";
import { makePageMarkdown } from "../src/resources/pages";

// To record, put a token in `.env` as NOTION_ACCESS_TOKEN, delete the
// cassette, and run `NOTION_PLAN=standard pnpm test:ci test/api.vcr.test.ts`
// so the recording stays under Notion's limit. Then replace names, emails and
// workspace details with dummy values.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.NOTION_ACCESS_TOKEN !== undefined;

const services = Layer.mergeAll(
  VcrHttpClient.layer({ vcrName: "producer-notion" }).pipe(
    Layer.provide(FileSystemCassetteStore.layer()),
    Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
  ),
  ConfigProvider.layer(
    ConfigProvider.fromEnv().pipe(
      ConfigProvider.orElse(
        // The higher limit keeps a replay from waiting on the rate limiter.
        ConfigProvider.fromUnknown({
          NOTION_ACCESS_TOKEN: "notion_placeholder",
          NOTION_PLAN: "business",
        }),
      ),
    ),
  ),
);
const connectorLayer = NotionConnector.layerConfig(NotionConnector.NotionConfigDef.config).pipe(
  Layer.provide(services),
);
const clientLayer = NotionClient.layerConfig(NotionConnectionConfigDef.config).pipe(
  Layer.provide(services),
);

const cutoff = "2026-12-11T15:00:00.000Z";
const since = "2026-12-01T00:00:00.000Z";
// "Engineering handbook", with a comment thread on the page and one on a block.
const handbookPage = "433c3a62-c494-8156-b19b-cb77e0d312a6";

/** Checks the tables, backfills them, reads changes once, and counts the rows. */
const read = (names: ReadonlyArray<string>, options: { readonly changes: boolean }) =>
  Effect.gen(function* () {
    const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
    const connector = yield* NotionConnector.NotionConnector.pipe(Effect.provide(built));
    const check = yield* ConnectorApp.check(NotionConnector.NotionConnector, built, {
      resources: connector.resources
        .map((resource) => resource.name)
        .filter((name) => names.includes(name)),
    });
    const rows: Record<string, string> = {};
    for (const resource of connector.resources) {
      if (!names.includes(resource.name) || check[resource.name]?._tag !== "ok") continue;
      let backfilled = 0;
      let pageCursor: CursorTypes.Value | undefined;
      for (const backfill = resource.backfill; backfill !== undefined; ) {
        const page = yield* backfill.fetch({
          cutoff,
          ...(pageCursor === undefined ? {} : { pageCursor }),
        });
        backfilled += page.rows.length;
        if (!page.hasMore) break;
        pageCursor = page.nextPageCursor;
      }
      const changed =
        resource.changes && options.changes
          ? (yield* resource.changes.fetch({ cursor: since })).rows.length
          : 0;
      rows[resource.name] = `${backfilled} backfilled, ${changed} changed`;
    }
    return { check, rows };
  });

describe.skipIf(!canRun)("Notion API (vcr)", () => {
  it.live(
    "reads pages, databases and the workspace",
    () =>
      Effect.gen(function* () {
        const names = [
          "pages",
          "data_sources",
          "databases",
          "data_source_templates",
          "views",
          "users",
          "custom_emojis",
          "agents",
          "agent_sessions",
          "agent_session_events",
        ];
        expect(yield* read(names, { changes: true })).toMatchInlineSnapshot(`
          {
            "check": {
              "agent_session_events": {
                "_tag": "error",
                "message": "Notion API returned 400 for /sessions/query: validation_error: This endpoint requires a business plan",
              },
              "agent_sessions": {
                "_tag": "error",
                "message": "Notion API returned 400 for /sessions/query: validation_error: This endpoint requires a business plan",
              },
              "agents": {
                "_tag": "error",
                "message": "Notion API returned 400 for /agents/query: validation_error: This endpoint requires a business plan",
              },
              "custom_emojis": {
                "_tag": "ok",
              },
              "data_source_templates": {
                "_tag": "ok",
              },
              "data_sources": {
                "_tag": "ok",
              },
              "databases": {
                "_tag": "ok",
              },
              "pages": {
                "_tag": "ok",
              },
              "users": {
                "_tag": "ok",
              },
              "views": {
                "_tag": "ok",
              },
            },
            "rows": {
              "custom_emojis": "0 backfilled, 1 changed",
              "data_source_templates": "0 backfilled, 2 changed",
              "data_sources": "0 backfilled, 9 changed",
              "databases": "0 backfilled, 9 changed",
              "pages": "82 backfilled, 83 changed",
              "users": "0 backfilled, 3 changed",
              "views": "0 backfilled, 15 changed",
            },
          }
        `);
      }),
    { timeout: 600_000 },
  );

  // Blocks, comments and Markdown take calls for each page, so read one page.
  it.live("reads blocks and Markdown of one page", () =>
    Effect.gen(function* () {
      const client = yield* NotionClient.NotionClient.pipe(Effect.provide(clientLayer));
      const blocks = makeBlocks(client).webhook?.handler;
      const markdown = makePageMarkdown(client).webhook?.handler;
      const payload = { id: handbookPage };
      const rows = {
        blocks: blocks ? (yield* blocks({ payload })).length : 0,
        markdown: markdown ? (yield* markdown({ payload })).length : 0,
      };
      expect(rows).toMatchInlineSnapshot(`
        {
          "blocks": 13,
          "markdown": 1,
        }
      `);
    }),
  );

  it.live("reads comments of one page", () =>
    Effect.gen(function* () {
      const client = yield* NotionClient.NotionClient.pipe(Effect.provide(clientLayer));
      const handler = makeComments(client).webhook?.handler;
      const rows = handler ? yield* handler({ payload: { id: handbookPage } }) : [];
      expect(rows.map((row) => ("plain_text" in row ? row.plain_text : row)))
        .toMatchInlineSnapshot(`
        [
          "Looks good overall.",
          "Thanks, updated the intro.",
          "Can we add an example here?",
        ]
      `);
    }),
  );
});
