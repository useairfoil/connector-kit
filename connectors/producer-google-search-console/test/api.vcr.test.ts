import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer, Option } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { generateKeyPairSync } from "node:crypto";
import { existsSync } from "node:fs";

import { SearchConsoleConnector } from "../src/index";

// Record with GSC_SITE_URL, GSC_CLIENT_EMAIL, and GSC_PRIVATE_KEY in `.env`:
// delete the cassette, set `now` and `cutoff` below to the recording time, run
// `pnpm test:ci test/api.vcr.test.ts`, then replace the site's URLs and queries
// with dummy values before committing. The cassette uses `sc-domain:example.com`.
const replaying = existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url));
const canRun = replaying || process.env.GSC_PRIVATE_KEY !== undefined;

// Replay still signs a JWT, so it needs some key. The assertion isn't matched.
const placeholderKey = generateKeyPairSync("rsa", { modulusLength: 2048 })
  .privateKey.export({ type: "pkcs8", format: "pem" })
  .toString();

// Replay ignores `.env`, so a real site there can't miss the cassette and call
// the live API. Fixed days keep the requests the same.
const configLayer = ConfigProvider.layer(
  ConfigProvider.fromUnknown({ GSC_START_DATE: "2026-11-27", GSC_LOOKBACK_DAYS: "2" }).pipe(
    ConfigProvider.orElse(
      replaying
        ? ConfigProvider.fromUnknown({
            GSC_SITE_URL: "sc-domain:example.com",
            GSC_CLIENT_EMAIL: "reader@example.iam.gserviceaccount.com",
            GSC_PRIVATE_KEY: placeholderKey,
          })
        : ConfigProvider.fromEnv(),
    ),
  ),
);

const connectorLayer = SearchConsoleConnector.layerConfig(
  SearchConsoleConnector.SearchConsoleConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-google-search-console",
      // `Authorization` is redacted by default; the token exchange isn't.
      redact: {
        requestBodyReplacements: { assertion: "jwt-placeholder" },
        responseBodyReplacements: { access_token: "google-access-token-placeholder" },
      },
      matchIgnore: { requestBodyKeys: ["assertion"] },
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(configLayer),
);

// The token's JWT is signed with this clock too, so set it to the time you
// record, or Google rejects the JWT.
const now = Date.parse("2026-12-02T20:45:00.000Z");
// Backfill reads 11-27 to 12-01; changes read 11-30 and 12-01. Days after
// 11-30 aren't final yet, so they come back empty.
const cutoff = "2026-12-02T20:00:00.000Z";

describe.skipIf(!canRun)("Google Search Console API (vcr)", () => {
  it.effect(
    "checks, backfills, and reads changes for every resource",
    () =>
      Effect.gen(function* () {
        yield* TestClock.setTime(now);
        const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
        const connector = yield* SearchConsoleConnector.SearchConsoleConnector.pipe(
          Effect.provide(built),
        );
        const check = yield* ConnectorApp.check(
          SearchConsoleConnector.SearchConsoleConnector,
          built,
          { resources: connector.resources.map((resource) => resource.name) },
        );

        const results: Record<string, unknown> = {};
        for (const resource of connector.resources) {
          const backfill = yield* Effect.fromOption(Option.fromNullishOr(resource.backfill));
          const changes = yield* Effect.fromOption(Option.fromNullishOr(resource.changes));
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
          results[resource.name] = `${backfilled} backfilled, ${changed} changed`;
        }

        expect({
          failedChecks: Object.entries(check).flatMap(([name, result]) =>
            result._tag === "ok" ? [] : [name],
          ),
          results,
        }).toMatchInlineSnapshot(`
          {
            "failedChecks": [],
            "results": {
              "pages": "6 backfilled, 2 changed",
              "queries": "1 backfilled, 1 changed",
              "search_appearance": "0 backfilled, 0 changed",
              "site_totals": "25 backfilled, 9 changed",
              "sitemaps": "0 backfilled, 0 changed",
              "url_inspections": "19 backfilled, 0 changed",
            },
          }
        `);
      }),
    { timeout: 600_000 },
  );
});
