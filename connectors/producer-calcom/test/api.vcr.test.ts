import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { CalcomConnector } from "../src/index";

// To record, put a key in `.env` as CALCOM_API_KEY, delete the cassette, and
// run `pnpm test:ci test/api.vcr.test.ts`. Then replace the account's email,
// username and name with dummy values. The test account has no organization,
// so organization tables fail their check here.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.CALCOM_API_KEY !== undefined;

const connectorLayer = CalcomConnector.layerConfig(CalcomConnector.CalcomConfigDef.config).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-calcom",
      // Webhooks carry their signing secret.
      redact: { responseBodyKeys: ["secret"] },
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(ConfigProvider.fromUnknown({ CALCOM_API_KEY: "cal_placeholder" })),
      ),
    ),
  ),
);

// Set to the recording time, since request params come from the clock.
const now = Date.parse("2026-12-05T05:30:00.000Z");
const cutoff = "2026-12-05T05:30:00.000Z";
const since = "2026-12-04T19:53:30.000Z";

/** Checks every table, then backfills and reads changes once, and counts the rows. */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* CalcomConnector.CalcomConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(CalcomConnector.CalcomConnector, built, {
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

describe.skipIf(!canRun)("Cal.com API (vcr)", () => {
  it.effect("checks every table, then backfills and reads changes", () =>
    Effect.gen(function* () {
      expect(yield* readAll).toMatchInlineSnapshot(`
        {
          "check": {
            "attributes": {
              "_tag": "error",
              "message": "This table needs CALCOM_SCOPE=organization",
            },
            "booking_references": {
              "_tag": "ok",
            },
            "bookings": {
              "_tag": "ok",
            },
            "calendars": {
              "_tag": "ok",
            },
            "conferencing_apps": {
              "_tag": "ok",
            },
            "contact_tags": {
              "_tag": "ok",
            },
            "contacts": {
              "_tag": "ok",
            },
            "event_registrations": {
              "_tag": "ok",
            },
            "event_type_history": {
              "_tag": "ok",
            },
            "event_types": {
              "_tag": "ok",
            },
            "events": {
              "_tag": "ok",
            },
            "out_of_office": {
              "_tag": "ok",
            },
            "routing_form_responses": {
              "_tag": "error",
              "message": "This table needs CALCOM_SCOPE=organization",
            },
            "routing_forms": {
              "_tag": "error",
              "message": "This table needs CALCOM_SCOPE=organization",
            },
            "schedules": {
              "_tag": "ok",
            },
            "team_memberships": {
              "_tag": "ok",
            },
            "teams": {
              "_tag": "ok",
            },
            "users": {
              "_tag": "ok",
            },
            "video_recordings": {
              "_tag": "ok",
            },
            "video_sessions": {
              "_tag": "ok",
            },
            "webhooks": {
              "_tag": "ok",
            },
            "workflows": {
              "_tag": "ok",
            },
          },
          "rows": {
            "booking_references": "0 backfilled, 0 changed",
            "bookings": "7 backfilled, 7 changed",
            "calendars": "0 backfilled, 0 changed",
            "conferencing_apps": "0 backfilled, 0 changed",
            "contact_tags": "0 backfilled, 1 changed",
            "contacts": "0 backfilled, 2 changed",
            "event_registrations": "0 backfilled, 0 changed",
            "event_type_history": "0 backfilled, 2 changed",
            "event_types": "0 backfilled, 2 changed",
            "events": "0 backfilled, 2 changed",
            "out_of_office": "0 backfilled, 1 changed",
            "schedules": "0 backfilled, 2 changed",
            "team_memberships": "0 backfilled, 0 changed",
            "teams": "0 backfilled, 0 changed",
            "users": "0 backfilled, 1 changed",
            "video_recordings": "0 backfilled, 0 changed",
            "video_sessions": "0 backfilled, 0 changed",
            "webhooks": "0 backfilled, 1 changed",
            "workflows": "0 backfilled, 0 changed",
          },
        }
      `);
    }),
  );
});
