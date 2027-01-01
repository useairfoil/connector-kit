import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { SurveyMonkeyConnector } from "../src/index";

// To record, put a token in `.env` as SURVEYMONKEY_ACCESS_TOKEN, delete the
// cassette, set `now` below, and run `pnpm test:ci test/api.vcr.test.ts`.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.SURVEYMONKEY_ACCESS_TOKEN !== undefined;

const connectorLayer = SurveyMonkeyConnector.layerConfig(
  SurveyMonkeyConnector.SurveyMonkeyConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-surveymonkey",
      redact: {
        responseHeaders: ["set-cookie"],
        // The test account's owner, the respondents' IPs, and links that let
        // anyone edit a survey or a response.
        responseBodyReplacements: {
          username: "test-user",
          first_name: "Test",
          last_name: "User",
          email: "test@example.com",
          ip_address: "203.0.113.10",
          edit_url: "https://www.surveymonkey.com/r/?sm=redacted",
        },
      },
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(
          ConfigProvider.fromUnknown({ SURVEYMONKEY_ACCESS_TOKEN: "placeholder" }),
        ),
      ),
    ),
  ),
);

// Set to the recording time, since request params come from the clock.
const now = Date.parse("2026-12-09T12:15:00.000Z");
const cutoff = "2026-12-09T12:15:00.000Z";
const since = "2026-12-09T11:15:00.000Z";

/** Checks every table, backfills, reads changes once, and counts the rows. */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* SurveyMonkeyConnector.SurveyMonkeyConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(SurveyMonkeyConnector.SurveyMonkeyConnector, built, {
    resources: connector.resources.map((resource) => resource.name),
  });
  const fed = new Set(connector.changes?.resources.map(({ name }) => name));
  const feed: Readonly<Record<string, ReadonlyArray<unknown>>> = connector.changes
    ? (yield* connector.changes.fetch({ cursor: since, selected: fed })).rows
    : {};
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
      : (feed[resource.name]?.length ?? 0);
    rows[resource.name] = `${backfilled} backfilled, ${changed} changed`;
  }
  return { check, rows };
});

describe.skipIf(!canRun)("SurveyMonkey API (vcr)", () => {
  it.effect("checks every table, then backfills and reads changes", () =>
    Effect.gen(function* () {
      expect(yield* readAll).toMatchInlineSnapshot(`
        {
          "check": {
            "collector_messages": {
              "_tag": "ok",
            },
            "collectors": {
              "_tag": "ok",
            },
            "contact_fields": {
              "_tag": "ok",
            },
            "contact_list_members": {
              "_tag": "ok",
            },
            "contact_lists": {
              "_tag": "ok",
            },
            "contacts": {
              "_tag": "ok",
            },
            "group_members": {
              "_tag": "ok",
            },
            "groups": {
              "_tag": "ok",
            },
            "message_recipients": {
              "_tag": "ok",
            },
            "question_options": {
              "_tag": "ok",
            },
            "response_answers": {
              "_tag": "ok",
            },
            "responses": {
              "_tag": "ok",
            },
            "roles": {
              "_tag": "error",
              "message": "SurveyMonkey API returned 403 for /roles: 1015: User does not have permission to access this endpoint.",
            },
            "survey_categories": {
              "_tag": "ok",
            },
            "survey_folders": {
              "_tag": "ok",
            },
            "survey_languages": {
              "_tag": "ok",
            },
            "survey_pages": {
              "_tag": "ok",
            },
            "survey_questions": {
              "_tag": "ok",
            },
            "survey_templates": {
              "_tag": "ok",
            },
            "surveys": {
              "_tag": "ok",
            },
            "team_survey_templates": {
              "_tag": "ok",
            },
            "users": {
              "_tag": "ok",
            },
            "webhooks": {
              "_tag": "ok",
            },
            "workgroup_members": {
              "_tag": "error",
              "message": "SurveyMonkey API returned 403 for /workgroups: 1015: User does not have permission to access this endpoint.",
            },
            "workgroup_shares": {
              "_tag": "error",
              "message": "SurveyMonkey API returned 403 for /workgroups: 1015: User does not have permission to access this endpoint.",
            },
            "workgroups": {
              "_tag": "error",
              "message": "SurveyMonkey API returned 403 for /workgroups: 1015: User does not have permission to access this endpoint.",
            },
          },
          "rows": {
            "collector_messages": "0 backfilled, 0 changed",
            "collectors": "0 backfilled, 2 changed",
            "contact_fields": "0 backfilled, 50 changed",
            "contact_list_members": "0 backfilled, 2 changed",
            "contact_lists": "0 backfilled, 1 changed",
            "contacts": "0 backfilled, 3 changed",
            "group_members": "0 backfilled, 0 changed",
            "groups": "0 backfilled, 0 changed",
            "message_recipients": "0 backfilled, 0 changed",
            "question_options": "0 backfilled, 27 changed",
            "response_answers": "38 backfilled, 38 changed",
            "responses": "8 backfilled, 8 changed",
            "survey_categories": "0 backfilled, 22 changed",
            "survey_folders": "0 backfilled, 1 changed",
            "survey_languages": "0 backfilled, 627 changed",
            "survey_pages": "0 backfilled, 4 changed",
            "survey_questions": "0 backfilled, 8 changed",
            "survey_templates": "0 backfilled, 576 changed",
            "surveys": "0 backfilled, 2 changed",
            "team_survey_templates": "0 backfilled, 0 changed",
            "users": "0 backfilled, 1 changed",
            "webhooks": "0 backfilled, 0 changed",
          },
        }
      `);
    }),
  );
});
