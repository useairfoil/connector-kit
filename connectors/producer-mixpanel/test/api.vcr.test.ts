import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes, type FetchChangesResult } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { MixpanelConnector } from "../src/index";

// To record, put the service account, project and workspace in `.env`,
// delete the cassette, and run `pnpm test:ci test/api.vcr.test.ts`. Then set
// the project and workspace IDs to the dummy values below, and the account's
// names and emails to dummy values, with a script. Replay with an empty env.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.MIXPANEL_SERVICE_ACCOUNT_SECRET !== undefined;

const connectorLayer = MixpanelConnector.layerConfig(
  MixpanelConnector.MixpanelConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({ vcrName: "producer-mixpanel" }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(
          ConfigProvider.fromUnknown({
            MIXPANEL_SERVICE_ACCOUNT_USERNAME: "airfoil.placeholder.mp-service-account",
            MIXPANEL_SERVICE_ACCOUNT_SECRET: "placeholder",
            MIXPANEL_PROJECT_ID: "1000001",
            MIXPANEL_WORKSPACE_ID: "1000002",
            MIXPANEL_START_DATE: "2026-12-15",
          }),
        ),
      ),
    ),
  ),
);

// Set to the recording time, since request params come from the clock.
const now = Date.parse("2026-12-19T12:04:00.000Z");
const cutoff = "2026-12-19T12:04:00.000Z";

/**
 * Checks every table, backfills, then reads changes twice: once right after
 * the backfill, and once more with nothing new. Counts the rows.
 */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* MixpanelConnector.MixpanelConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(MixpanelConnector.MixpanelConnector, built, {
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
    const changed: Array<number> = [];
    let cursor: CursorTypes.Value = cutoff;
    for (let run = 0; resource.changes !== undefined && run < 2; run++) {
      let count = 0;
      for (let fetch = 0; fetch < 20; fetch++) {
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

describe.skipIf(!canRun)("Mixpanel API (vcr)", () => {
  it.effect("checks every table, then backfills and reads changes twice", () =>
    Effect.gen(function* () {
      expect(yield* readAll).toMatchInlineSnapshot(`
        {
          "check": {
            "annotation_tags": {
              "_tag": "ok",
            },
            "annotations": {
              "_tag": "ok",
            },
            "cohort_members": {
              "_tag": "error",
              "message": "Mixpanel API returned 402 for /cohorts/list: Your plan does not allow API calls. Upgrade at mixpanel.com/pricing",
            },
            "cohorts": {
              "_tag": "error",
              "message": "Mixpanel API returned 402 for /cohorts/list: Your plan does not allow API calls. Upgrade at mixpanel.com/pricing",
            },
            "data_definition_tags": {
              "_tag": "ok",
            },
            "data_definitions": {
              "_tag": "ok",
            },
            "events": {
              "_tag": "ok",
            },
            "experiments": {
              "_tag": "ok",
            },
            "feature_flags": {
              "_tag": "ok",
            },
            "group_profiles": {
              "_tag": "ok",
            },
            "lookup_tables": {
              "_tag": "ok",
            },
            "user_profiles": {
              "_tag": "ok",
            },
            "warehouse_imports": {
              "_tag": "error",
              "message": "Mixpanel API returned 403 for /projects/1000001/warehouse-sources/imports: Failed condition "has_project_permissions": Agent is missing required project permissions",
            },
          },
          "rows": {
            "annotation_tags": "0 backfilled, 1 then 0 changed",
            "annotations": "0 backfilled, 1 then 0 changed",
            "data_definition_tags": "0 backfilled, 1 then 0 changed",
            "data_definitions": "0 backfilled, 50 then 0 changed",
            "events": "75 backfilled, 19 then 19 changed",
            "experiments": "0 backfilled, 1 then 0 changed",
            "feature_flags": "0 backfilled, 1 then 0 changed",
            "group_profiles": "0 backfilled, 0 then 0 changed",
            "lookup_tables": "0 backfilled, 1 then 0 changed",
            "user_profiles": "0 backfilled, 5 then 5 changed",
          },
        }
      `);
    }),
  );
});
