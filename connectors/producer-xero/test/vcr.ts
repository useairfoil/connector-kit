import { NodeServices } from "@effect/platform-node";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import {
  Clock,
  Config,
  ConfigProvider,
  Duration,
  Effect,
  Layer,
  Option,
  Schedule,
  Schema,
} from "effect";
import { FetchHttpClient, HttpClient, HttpClientRequest } from "effect/http";
import { RateLimiter } from "effect/persistence";
import { existsSync } from "node:fs";

import { XeroAuth } from "../src/client/auth";
import { XeroClient, XeroConnector } from "../src/index";

// Recorded against the Demo Company through a free Web app, which can't use
// client credentials. So the tests give the client a code-flow token and the
// tenant header. To record, put XERO_ACCESS_TOKEN and XERO_TENANT_ID for the
// right Demo Company in `.env`, delete the cassette, and run the test. Then
// replace the login user's name and email with dummy values.
export const canRun = (testFile: string) =>
  existsSync(new URL(`./__cassettes__/${testFile}.cassette`, import.meta.url)) ||
  process.env.XERO_ACCESS_TOKEN !== undefined;

const config = ConfigProvider.layer(
  ConfigProvider.fromEnv().pipe(
    ConfigProvider.orElse(
      ConfigProvider.fromUnknown({
        XERO_ACCESS_TOKEN: "placeholder",
        XERO_TENANT_ID: "tenant",
      }),
    ),
  ),
);

// Retries Xero's 429s under VCR, so only the final answer is recorded.
const live = Layer.effect(HttpClient.HttpClient)(
  HttpClient.HttpClient.pipe(
    Effect.map(
      HttpClient.retryTransient({
        retryOn: "response-only",
        schedule: Schedule.spaced("5 seconds"),
      }),
    ),
  ),
).pipe(Layer.provide(FetchHttpClient.layer));

const http = Layer.effect(HttpClient.HttpClient)(
  Effect.gen(function* () {
    const tenant = yield* Config.schema(Schema.String, "XERO_TENANT_ID");
    return (yield* HttpClient.HttpClient).pipe(
      HttpClient.mapRequest(HttpClientRequest.setHeader("xero-tenant-id", tenant)),
    );
  }),
).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-xero",
      redact: {
        requestHeaders: ["xero-tenant-id"],
        responseHeaders: ["xero-tenant-id", "xero-correlation-id", "set-cookie"],
      },
      matchIgnore: { requestHeaders: ["xero-tenant-id"] },
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, live)),
    ),
  ),
);

const auth = Layer.effect(XeroAuth)(
  Config.schema(Schema.Redacted(Schema.String), "XERO_ACCESS_TOKEN").pipe(
    Effect.map((token) => XeroAuth.of({ get: Effect.succeed(token), invalidate: Effect.void })),
  ),
);

// The real limiter can't refill while the clock below stands still. Recording
// is paced by Xero's own 429s instead.
const noLimit = Layer.succeed(RateLimiter.RateLimiter)({
  [RateLimiter.TypeId]: RateLimiter.TypeId,
  consume: ({ limit }) =>
    Effect.succeed({
      delay: Duration.zero,
      limit,
      remaining: limit,
      resetAfter: Duration.zero,
    }),
  adaptiveConsume: () => Effect.succeed({ delay: Duration.zero, epoch: 0, phase: "inactive" }),
  adaptiveFeedback: () => Effect.void,
});

const connectorLayer = Layer.effect(XeroConnector.XeroConnector)(
  XeroConnector.make({ webhookKey: Option.none() }),
).pipe(
  Layer.provide(XeroClient.layerWithoutAuth),
  Layer.provide([auth, http, noLimit]),
  Layer.provide(config),
);

const cutoff = "2026-12-15T12:00:00.000Z";

// `If-Modified-Since` comes from the clock, so the time stays at the recording
// time and the test moves it by hand. Waits stay real, so a retry after a 429
// still ends.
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
const halfHour = 30 * 60 * 1000;

/** Checks the tables, reads the first backfill page, then reads changes twice. */
const readTables = (pick: (name: string) => boolean) =>
  Effect.gen(function* () {
    time = Date.parse(cutoff);
    const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
    const connector = yield* XeroConnector.XeroConnector.pipe(Effect.provide(built));
    const check = yield* ConnectorApp.check(XeroConnector.XeroConnector, built, {
      resources: connector.resources.map((resource) => resource.name).filter(pick),
    });
    const rows: Record<string, string> = {};
    for (const resource of connector.resources.filter((resource) => pick(resource.name))) {
      const changes = resource.changes;
      if (check[resource.name]?._tag !== "ok" || changes === undefined) continue;
      const backfilled = resource.backfill
        ? (yield* resource.backfill.fetch({ cutoff })).rows.length
        : 0;
      time += halfHour;
      const first = yield* changes.fetch({ cursor: cutoff });
      time += halfHour;
      const second = yield* changes.fetch({ cursor: first.cursor });
      rows[resource.name] =
        `${backfilled} backfilled, ${first.rows.length} changed, ${second.rows.length} changed again`;
    }
    return { check, rows };
  });

export const readAll = (pick: (name: string) => boolean) =>
  Clock.Clock.pipe(
    Effect.flatMap((live) =>
      readTables(pick).pipe(Effect.provideService(Clock.Clock, fixedTime(live))),
    ),
  );
