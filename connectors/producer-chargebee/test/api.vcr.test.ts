import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { ChargebeeConnector } from "../src/index";

// To record, put CHARGEBEE_SITE and CHARGEBEE_API_KEY in `.env`, delete the
// cassette, and run `pnpm test:ci test/api.vcr.test.ts`. Then replace the site
// name with `acme-test`, and names, emails, phones, addresses, IPs and card
// details with dummy values, everywhere in the cassette. Set `now`, `cutoff`
// and `since` to the recording time, since request params come from the clock.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.CHARGEBEE_API_KEY !== undefined;

const connectorLayer = ChargebeeConnector.layerConfig(
  ChargebeeConnector.ChargebeeConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({ vcrName: "producer-chargebee" }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(
          ConfigProvider.fromUnknown({ CHARGEBEE_SITE: "acme-test", CHARGEBEE_API_KEY: "test" }),
        ),
      ),
    ),
  ),
);

const now = Date.parse("2026-12-09T12:00:00.000Z");
const cutoff = "2026-12-09T12:00:00.000Z";
const since = "2026-12-09T11:00:00.000Z";

/** Checks every table, then backfills and reads changes once, and counts the rows. */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* ChargebeeConnector.ChargebeeConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(ChargebeeConnector.ChargebeeConnector, built, {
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

describe.skipIf(!canRun)("Chargebee API (vcr)", () => {
  it.effect("checks every table, then backfills and reads changes", () =>
    Effect.gen(function* () {
      expect(yield* readAll).toMatchInlineSnapshot();
    }),
  );
});
