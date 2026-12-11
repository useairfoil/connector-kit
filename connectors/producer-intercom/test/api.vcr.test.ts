import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { IntercomConnector } from "../src/index";

// To record, put a token in `.env` as INTERCOM_ACCESS_TOKEN, delete the
// cassette, and run `pnpm test:ci test/api.vcr.test.ts`. Then replace names,
// emails and workspace details with dummy values. The test app has read
// permissions only, so tables that need "read and write" fail their check.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.INTERCOM_ACCESS_TOKEN !== undefined;

const connectorLayer = IntercomConnector.layerConfig(
  IntercomConnector.IntercomConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({ vcrName: "producer-intercom" }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(
          ConfigProvider.fromUnknown({ INTERCOM_ACCESS_TOKEN: "intercom_placeholder" }),
        ),
      ),
    ),
  ),
);

// Set to the recording time, since request params come from the clock.
const now = Date.parse("2026-12-11T12:00:00.000Z");
const cutoff = "2026-12-11T12:00:00.000Z";
const since = "2026-12-01T00:00:00.000Z";

/** Checks every table, then backfills and reads changes once, and counts the rows. */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* IntercomConnector.IntercomConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(IntercomConnector.IntercomConnector, built, {
    resources: connector.resources.map((resource) => resource.name),
  });
  const rows: Record<string, string> = {};
  for (const resource of connector.resources) {
    if (check[resource.name]?._tag !== "ok") continue;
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
    const changed = resource.changes
      ? (yield* resource.changes.fetch({ cursor: since })).rows.length
      : 0;
    rows[resource.name] = `${backfilled} backfilled, ${changed} changed`;
  }
  return { check, rows };
});

describe.skipIf(!canRun)("Intercom API (vcr)", () => {
  it.effect("checks every table, then backfills and reads changes", () =>
    Effect.gen(function* () {
      expect(yield* readAll).toMatchInlineSnapshot(`
        {
          "check": {
            "activity_logs": {
              "_tag": "ok",
            },
            "admins": {
              "_tag": "ok",
            },
            "article_versions": {
              "_tag": "ok",
            },
            "articles": {
              "_tag": "ok",
            },
            "audiences": {
              "_tag": "ok",
            },
            "away_status_reasons": {
              "_tag": "ok",
            },
            "brands": {
              "_tag": "ok",
            },
            "call_transcript_turns": {
              "_tag": "ok",
            },
            "calls": {
              "_tag": "ok",
            },
            "companies": {
              "_tag": "ok",
            },
            "company_notes": {
              "_tag": "ok",
            },
            "contact_activities": {
              "_tag": "ok",
            },
            "contact_notes": {
              "_tag": "ok",
            },
            "contact_segments": {
              "_tag": "ok",
            },
            "contacts": {
              "_tag": "ok",
            },
            "content_import_sources": {
              "_tag": "error",
              "message": "Intercom API returned 401 for /ai/content_import_sources: token_unauthorized: Not authorized to access resource",
            },
            "content_snippets": {
              "_tag": "ok",
            },
            "content_stats": {
              "_tag": "ok",
            },
            "conversation_attributes": {
              "_tag": "ok",
            },
            "conversation_handling_events": {
              "_tag": "ok",
            },
            "conversation_hitl_events": {
              "_tag": "ok",
            },
            "conversation_parts": {
              "_tag": "ok",
            },
            "conversation_team_segments": {
              "_tag": "ok",
            },
            "conversations": {
              "_tag": "ok",
            },
            "custom_object_instances": {
              "_tag": "ok",
            },
            "data_attributes": {
              "_tag": "ok",
            },
            "data_connector_executions": {
              "_tag": "ok",
            },
            "data_connector_versions": {
              "_tag": "ok",
            },
            "data_connectors": {
              "_tag": "ok",
            },
            "data_events": {
              "_tag": "ok",
            },
            "dynamic_contents": {
              "_tag": "ok",
            },
            "email_settings": {
              "_tag": "ok",
            },
            "external_pages": {
              "_tag": "error",
              "message": "Intercom API returned 401 for /ai/external_pages: token_unauthorized: Not authorized to access resource",
            },
            "folders": {
              "_tag": "ok",
            },
            "help_center_collections": {
              "_tag": "ok",
            },
            "help_center_redirects": {
              "_tag": "ok",
            },
            "help_centers": {
              "_tag": "ok",
            },
            "internal_articles": {
              "_tag": "ok",
            },
            "macros": {
              "_tag": "ok",
            },
            "news_items": {
              "_tag": "ok",
            },
            "newsfeeds": {
              "_tag": "ok",
            },
            "office_hours_exceptions": {
              "_tag": "error",
              "message": "Intercom API returned 401 for /office_hours_schedules: token_unauthorized: Not authorized to access resource",
            },
            "office_hours_schedules": {
              "_tag": "error",
              "message": "Intercom API returned 401 for /office_hours_schedules: token_unauthorized: Not authorized to access resource",
            },
            "roles": {
              "_tag": "ok",
            },
            "segments": {
              "_tag": "ok",
            },
            "side_conversation_parts": {
              "_tag": "ok",
            },
            "subscription_types": {
              "_tag": "ok",
            },
            "tags": {
              "_tag": "ok",
            },
            "team_metrics": {
              "_tag": "ok",
            },
            "teams": {
              "_tag": "ok",
            },
            "ticket_parts": {
              "_tag": "ok",
            },
            "ticket_states": {
              "_tag": "ok",
            },
            "ticket_type_attributes": {
              "_tag": "ok",
            },
            "ticket_types": {
              "_tag": "ok",
            },
            "tickets": {
              "_tag": "ok",
            },
          },
          "rows": {
            "activity_logs": "21 backfilled, 21 changed",
            "admins": "0 backfilled, 2 changed",
            "article_versions": "1 backfilled, 1 changed",
            "articles": "0 backfilled, 1 changed",
            "audiences": "0 backfilled, 0 changed",
            "away_status_reasons": "0 backfilled, 9 changed",
            "brands": "0 backfilled, 1 changed",
            "call_transcript_turns": "0 backfilled, 0 changed",
            "calls": "0 backfilled, 0 changed",
            "companies": "7 backfilled, 7 changed",
            "company_notes": "1 backfilled, 1 changed",
            "contact_activities": "0 backfilled, 10 changed",
            "contact_notes": "2 backfilled, 2 changed",
            "contact_segments": "0 backfilled, 8 changed",
            "contacts": "8 backfilled, 9 changed",
            "content_snippets": "0 backfilled, 0 changed",
            "content_stats": "0 backfilled, 0 changed",
            "conversation_attributes": "0 backfilled, 0 changed",
            "conversation_handling_events": "0 backfilled, 0 changed",
            "conversation_hitl_events": "0 backfilled, 0 changed",
            "conversation_parts": "43 backfilled, 43 changed",
            "conversation_team_segments": "0 backfilled, 0 changed",
            "conversations": "9 backfilled, 10 changed",
            "custom_object_instances": "0 backfilled, 0 changed",
            "data_attributes": "0 backfilled, 52 changed",
            "data_connector_executions": "0 backfilled, 0 changed",
            "data_connector_versions": "0 backfilled, 0 changed",
            "data_connectors": "0 backfilled, 0 changed",
            "data_events": "3 backfilled, 0 changed",
            "dynamic_contents": "0 backfilled, 0 changed",
            "email_settings": "0 backfilled, 0 changed",
            "folders": "0 backfilled, 2 changed",
            "help_center_collections": "0 backfilled, 1 changed",
            "help_center_redirects": "0 backfilled, 0 changed",
            "help_centers": "0 backfilled, 1 changed",
            "internal_articles": "0 backfilled, 2 changed",
            "macros": "0 backfilled, 4 changed",
            "news_items": "0 backfilled, 0 changed",
            "newsfeeds": "0 backfilled, 0 changed",
            "roles": "0 backfilled, 0 changed",
            "segments": "0 backfilled, 3 changed",
            "side_conversation_parts": "0 backfilled, 0 changed",
            "subscription_types": "0 backfilled, 4 changed",
            "tags": "0 backfilled, 4 changed",
            "team_metrics": "0 backfilled, 0 changed",
            "teams": "0 backfilled, 0 changed",
            "ticket_parts": "7 backfilled, 7 changed",
            "ticket_states": "0 backfilled, 5 changed",
            "ticket_type_attributes": "0 backfilled, 7 changed",
            "ticket_types": "0 backfilled, 2 changed",
            "tickets": "2 backfilled, 2 changed",
          },
        }
      `);
    }),
  );
});
