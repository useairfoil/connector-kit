import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes, type FetchChangesResult } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { AmplitudeConnector } from "../src/index";

// To record, put the keys and project in `.env`, delete the cassette, and run
// `pnpm test:ci test/api.vcr.test.ts`. Then set the project ID to the dummy
// value below, and the account's names and emails to dummy values, with a
// script. Replay with an empty env.
//
// VCR keeps bodies as text, so it can't replay an export ZIP. The clock is set
// to before the test events' hour was ready, so every export hour is a `404`.
// `client.test.ts` decodes a real export.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.AMPLITUDE_SECRET_KEY !== undefined;

const connectorLayer = AmplitudeConnector.layerConfig(
  AmplitudeConnector.AmplitudeConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({ vcrName: "producer-amplitude" }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(
          ConfigProvider.fromUnknown({
            AMPLITUDE_API_KEY: "placeholder",
            AMPLITUDE_SECRET_KEY: "placeholder",
            AMPLITUDE_PROJECT_ID: "1000001",
            AMPLITUDE_EXPERIMENT_MANAGEMENT_KEY: "placeholder",
            AMPLITUDE_START_DATE: "2026-12-14",
          }),
        ),
      ),
    ),
  ),
);

// Set to the recording time, since request params come from the clock.
const now = Date.parse("2026-12-14T13:00:00.000Z");
const cutoff = "2026-12-14T13:00:00.000Z";

/**
 * Checks every table, backfills, then reads changes twice: once right after
 * the backfill, and once more with nothing new. Reports re-read 30 days a
 * day at a time, so a run stops after 3 fetches. Counts the rows. The clock
 * moves a minute before each fetch, so calls that wait for our rate limit
 * don't wait forever.
 */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* AmplitudeConnector.AmplitudeConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(AmplitudeConnector.AmplitudeConnector, built, {
    resources: connector.resources.map((resource) => resource.name),
  });
  const rows: Record<string, string> = {};
  for (const resource of connector.resources) {
    if (check[resource.name]?._tag !== "ok") continue;
    let backfilled = 0;
    let pageCursor: CursorTypes.Value | undefined;
    for (const backfill = resource.backfill; backfill !== undefined; ) {
      yield* TestClock.adjust("1 minute");
      const page = yield* backfill.fetch({
        cutoff,
        ...(pageCursor === undefined ? {} : { pageCursor }),
      });
      backfilled += page.rows.length;
      if (!page.hasMore) break;
      pageCursor = page.nextPageCursor;
    }
    const changed: Array<number> = [];
    let cursor: CursorTypes.Value = cutoff;
    for (let run = 0; resource.changes !== undefined && run < 2; run++) {
      let count = 0;
      for (let fetch = 0; fetch < 3; fetch++) {
        yield* TestClock.adjust("1 minute");
        const result: FetchChangesResult<object> = yield* resource.changes.fetch({ cursor });
        count += result.rows.length;
        cursor = result.cursor;
        if (!result.hasMore) break;
      }
      changed.push(count);
    }
    rows[resource.name] = `${backfilled} backfilled, ${changed.join(" then ")} changed`;
  }
  return { check, rows };
});

describe.skipIf(!canRun)("Amplitude API (vcr)", () => {
  it.effect(
    "checks every table, then backfills and reads changes twice",
    () =>
      Effect.gen(function* () {
        expect(yield* readAll).toMatchInlineSnapshot(`
        {
          "check": {
            "agent_sessions": {
              "_tag": "ok",
            },
            "annotation_categories": {
              "_tag": "ok",
            },
            "annotations": {
              "_tag": "ok",
            },
            "cohort_members": {
              "_tag": "ok",
            },
            "cohorts": {
              "_tag": "ok",
            },
            "daily_session_lengths": {
              "_tag": "ok",
            },
            "daily_usage": {
              "_tag": "ok",
            },
            "daily_user_composition": {
              "_tag": "ok",
            },
            "deployments": {
              "_tag": "ok",
            },
            "event_categories": {
              "_tag": "ok",
            },
            "event_properties": {
              "_tag": "ok",
            },
            "event_totals": {
              "_tag": "ok",
            },
            "event_types": {
              "_tag": "ok",
            },
            "events": {
              "_tag": "ok",
            },
            "experiments": {
              "_tag": "ok",
            },
            "flag_versions": {
              "_tag": "ok",
            },
            "flags": {
              "_tag": "ok",
            },
            "group_properties": {
              "_tag": "ok",
            },
            "holdouts": {
              "_tag": "ok",
            },
            "lookup_tables": {
              "_tag": "error",
              "message": "Amplitude API returned 403 for /api/3/lookup_table: Forbidden",
            },
            "mutex_groups": {
              "_tag": "ok",
            },
            "revenue_ltv": {
              "_tag": "ok",
            },
            "user_properties": {
              "_tag": "ok",
            },
          },
          "rows": {
            "agent_sessions": "0 backfilled, 0 then 0 changed",
            "annotation_categories": "0 backfilled, 2 then 0 changed",
            "annotations": "0 backfilled, 2 then 0 changed",
            "cohort_members": "0 backfilled, 0 then 0 changed",
            "cohorts": "0 backfilled, 1 then 0 changed",
            "daily_session_lengths": "0 backfilled, 1 then 0 changed",
            "daily_usage": "0 backfilled, 1 then 31 changed",
            "daily_user_composition": "0 backfilled, 19 then 0 changed",
            "deployments": "0 backfilled, 1 then 0 changed",
            "event_categories": "0 backfilled, 1 then 0 changed",
            "event_properties": "0 backfilled, 22 then 0 changed",
            "event_totals": "0 backfilled, 4 then 0 changed",
            "event_types": "0 backfilled, 4 then 0 changed",
            "events": "0 backfilled, 0 then 0 changed",
            "experiments": "0 backfilled, 1 then 0 changed",
            "flag_versions": "3 backfilled, 0 then 0 changed",
            "flags": "0 backfilled, 1 then 0 changed",
            "group_properties": "0 backfilled, 2 then 0 changed",
            "holdouts": "0 backfilled, 0 then 0 changed",
            "mutex_groups": "0 backfilled, 0 then 0 changed",
            "revenue_ltv": "0 backfilled, 0 then 4 changed",
            "user_properties": "0 backfilled, 20 then 0 changed",
          },
        }
      `);
      }),
    // Recording takes minutes: each Amplitude call takes a second or more.
    600_000,
  );
});
