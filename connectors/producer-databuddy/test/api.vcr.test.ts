import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { DatabuddyConnector } from "../src/index";

// Record with DATABUDDY_API_KEY in `.env` for a test organization: delete the
// cassette, set `now` and `cutoff` below to the recording time, run
// `pnpm test:ci test/api.vcr.test.ts`, then replace visitor locations and IDs
// with dummy values before committing.
const replaying = existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url));
const canRun = replaying || process.env.DATABUDDY_API_KEY !== undefined;

// Replay ignores `.env`, so a real key there can't miss the cassette and call
// the live API. A fixed start date keeps the requests the same.
const configLayer = ConfigProvider.layer(
  ConfigProvider.fromUnknown({ DATABUDDY_START_DATE: "2026-11-01" }).pipe(
    ConfigProvider.orElse(
      replaying
        ? ConfigProvider.fromUnknown({ DATABUDDY_API_KEY: "dbdy_placeholder" })
        : ConfigProvider.fromEnv(),
    ),
  ),
);

const connectorLayer = DatabuddyConnector.layerConfig(
  DatabuddyConnector.DatabuddyConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-databuddy",
      redact: { requestHeaders: ["x-api-key"] },
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(configLayer),
);

// Requests carry times from this clock, so set both to the recording time.
const now = Date.parse("2026-12-03T10:44:00.000Z");
const cutoff = "2026-12-03T10:40:30.000Z";

describe.skipIf(!canRun)("Databuddy API (vcr)", () => {
  it.effect(
    "checks, backfills, and reads changes for every resource",
    () =>
      Effect.gen(function* () {
        yield* TestClock.setTime(now);
        const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
        const connector = yield* DatabuddyConnector.DatabuddyConnector.pipe(Effect.provide(built));
        const check = yield* ConnectorApp.check(DatabuddyConnector.DatabuddyConnector, built, {
          resources: connector.resources.map((resource) => resource.name),
        });

        const results: Record<string, unknown> = {};
        for (const resource of connector.resources) {
          const backfill = yield* Effect.fromOption(Option.fromNullishOr(resource.backfill));
          const changes = yield* Effect.fromOption(Option.fromNullishOr(resource.changes));
          const read = Effect.gen(function* () {
            let backfilled = 0;
            let pageCursor: string | undefined;
            for (;;) {
              const page = yield* backfill.fetch({ cutoff, ...(pageCursor ? { pageCursor } : {}) });
              backfilled += page.rows.length;
              if (!page.hasMore) break;
              pageCursor = String(page.nextPageCursor);
            }
            let changed = 0;
            let cursor = cutoff;
            for (;;) {
              const result = yield* changes.fetch({ cursor });
              changed += result.rows.length;
              cursor = String(result.cursor);
              if (result.hasMore !== true) break;
            }
            return `${backfilled} backfilled, ${changed} changed`;
          });
          // Some tables need a paid plan, and fail alone.
          results[resource.name] = yield* read.pipe(
            Effect.catch((error) => Effect.succeed(error.message)),
          );
        }

        expect({
          failedChecks: Object.entries(check).flatMap(([name, result]) =>
            result._tag === "ok" ? [] : [name],
          ),
          results,
        }).toMatchInlineSnapshot(`
          {
            "failedChecks": [
              "errors",
            ],
            "results": {
              "custom_events": "3 backfilled, 3 changed",
              "engagement": "0 backfilled, 5 changed",
              "errors": "Databuddy API returned 402 FEATURE_UNAVAILABLE for errors: Error tracking is not available on your plan. Upgrade to Hobby to unlock it.",
              "events": "1 backfilled, 10 changed",
              "outgoing_links": "0 backfilled, 1 changed",
              "web_vitals": "3 backfilled, 7 changed",
              "websites": "1 backfilled, 1 changed",
            },
          }
        `);
      }),
    { timeout: 600_000 },
  );
});
