import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { Clock, Config, ConfigProvider, Effect, Layer, Option, Redacted, Schema } from "effect";
import { FetchHttpClient } from "effect/http";
import { existsSync } from "node:fs";

import { LinkedInAdsAuth } from "../src/client/auth";
import { LinkedInAdsClient, LinkedInAdsConnector } from "../src/index";

// Records with an access token, so the cassette never holds the client secret
// or refresh token. To record, put LINKEDIN_ADS_ACCESS_TOKEN (scopes r_ads and
// r_ads_reporting) in `.env`, delete the cassette and run this test. Then
// replace names, people and account IDs with dummy values.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.LINKEDIN_ADS_ACCESS_TOKEN !== undefined;

const http = VcrHttpClient.layer({ vcrName: "producer-linkedin-ads" }).pipe(
  Layer.provide(FileSystemCassetteStore.layer()),
  Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
);

const auth = Layer.effect(LinkedInAdsAuth)(
  Config.schema(Schema.Redacted(Schema.String), "LINKEDIN_ADS_ACCESS_TOKEN").pipe(
    Config.withDefault(Redacted.make("placeholder")),
    Effect.map((token) =>
      LinkedInAdsAuth.of({ get: Effect.succeed(token), invalidate: Effect.void }),
    ),
  ),
);

// A short report range and lookback keep the recording small.
const connectorLayer = Layer.effect(LinkedInAdsConnector.LinkedInAdsConnector)(
  LinkedInAdsConnector.make({
    clientId: "client",
    clientSecret: Redacted.make("secret"),
    refreshToken: Redacted.make("refresh"),
    adAccountIds: Option.none(),
    startDate: Option.some("2026-11-01"),
    lookbackDays: 3,
  }),
).pipe(
  Layer.provide(LinkedInAdsClient.layerWithoutAuth),
  Layer.provide([auth, http]),
  Layer.provide(ConfigProvider.layer(ConfigProvider.fromEnv())),
);

const cutoff = "2026-12-17T12:00:00.000Z";

// Report windows and change cursors come from the clock, so time stays at the
// recording time. Waits stay real.
let time = Date.parse(cutoff);
const fixedTime = (live: Clock.Clock): Clock.Clock => ({
  currentTimeMillisUnsafe: () => time,
  currentTimeMillis: Effect.sync(() => time),
  currentTimeNanosUnsafe: () => BigInt(time) * 1_000_000n,
  currentTimeNanos: Effect.sync(() => BigInt(time) * 1_000_000n),
  monotonicTimeNanosUnsafe: () => live.monotonicTimeNanosUnsafe(),
  monotonicTimeNanos: live.monotonicTimeNanos,
  sleep: (duration) => live.sleep(duration),
});

/** Checks every table, reads the first backfill page, then reads changes twice. */
const readAll = Effect.gen(function* () {
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* LinkedInAdsConnector.LinkedInAdsConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(LinkedInAdsConnector.LinkedInAdsConnector, built, {
    resources: connector.resources.map((resource) => resource.name),
  });
  const rows: Record<string, string> = {};
  for (const resource of connector.resources) {
    const { backfill, changes } = resource;
    if (check[resource.name]?._tag !== "ok" || !backfill || !changes) continue;
    const backfilled = (yield* backfill.fetch({ cutoff })).rows.length;
    time += 60 * 60 * 1000;
    const first = yield* changes.fetch({ cursor: cutoff });
    time += 60 * 60 * 1000;
    const second = yield* changes.fetch({ cursor: first.cursor });
    rows[resource.name] =
      `${backfilled} backfilled, ${first.rows.length} changed, ${second.rows.length} changed again`;
  }
  return { check, rows };
});

describe.skipIf(!canRun)("LinkedIn Ads API (vcr)", () => {
  it.live("checks every table, backfills, then reads changes twice", () =>
    Clock.Clock.pipe(
      Effect.flatMap((live) => readAll.pipe(Effect.provideService(Clock.Clock, fixedTime(live)))),
      Effect.map((result) => expect(result).toMatchInlineSnapshot()),
    ),
  );
});
