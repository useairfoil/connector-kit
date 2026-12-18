import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { DeelConnector } from "../src/index";

// To record, put a sandbox token in `.env` as DEEL_API_TOKEN, with
// DEEL_API_BASE_URL=https://api-staging.letsdeel.com/rest. Delete the cassette,
// set `now` below to the current time, and run `pnpm test:ci test/api.vcr.test.ts`.
// Then replace names, emails and addresses with dummy values, and replay with
// no `.env`.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.DEEL_API_TOKEN !== undefined;

const connectorLayer = DeelConnector.layerConfig(DeelConnector.DeelConfigDef.config).pipe(
  Layer.provide(
    VcrHttpClient.layer({ vcrName: "producer-deel" }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(
          ConfigProvider.fromUnknown({
            DEEL_API_TOKEN: "deel_placeholder",
            DEEL_API_BASE_URL: "https://api-staging.letsdeel.com/rest",
          }),
        ),
      ),
    ),
  ),
);

// Set to the recording time, since request params come from the clock.
const now = Date.parse("2026-12-07T12:00:00.000Z");
const cutoff = "2026-12-07T12:00:00.000Z";
const since = "2026-12-07T11:00:00.000Z";

/** Checks every table, then backfills and reads changes once, and counts the rows. */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* DeelConnector.DeelConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(DeelConnector.DeelConnector, built, {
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

describe.skipIf(!canRun)("Deel API (vcr)", () => {
  it.effect(
    "checks every table, then backfills and reads changes",
    () =>
      Effect.gen(function* () {
        expect(yield* readAll).toMatchInlineSnapshot();
      }),
    600_000,
  );
});
