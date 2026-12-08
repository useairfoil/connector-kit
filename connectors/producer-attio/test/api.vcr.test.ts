import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { existsSync } from "node:fs";

import { AttioConnector } from "../src/index";

// To record, put a read-only key in `.env` as ATTIO_API_KEY, delete the
// cassette, and run `pnpm test:ci test/api.vcr.test.ts`. Then replace the
// member's name and email and the workspace slug with dummy values.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.ATTIO_API_KEY !== undefined;

const connectorLayer = AttioConnector.layerConfig(AttioConnector.AttioConfigDef.config).pipe(
  Layer.provide(
    VcrHttpClient.layer({ vcrName: "producer-attio" }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(ConfigProvider.fromUnknown({ ATTIO_API_KEY: "placeholder" })),
      ),
    ),
  ),
);

const readAll = Effect.gen(function* () {
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* AttioConnector.AttioConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(AttioConnector.AttioConnector, built, {
    resources: connector.resources.map((resource) => resource.name),
  });
  const rows: Record<string, number> = {};
  for (const resource of connector.resources) {
    if (check[resource.name]?._tag !== "ok" || resource.changes === undefined) continue;
    rows[resource.name] = (yield* resource.changes.fetch({
      cursor: "2026-12-07T00:00:00.000Z",
    })).rows.length;
  }
  return { check, rows };
});

describe.skipIf(!canRun)("Attio API (vcr)", () => {
  // Live clock, since the rate limiter waits in real time.
  it.live(
    "checks every table, then reads each",
    () =>
      Effect.gen(function* () {
        expect(yield* readAll).toMatchInlineSnapshot(`
          {
            "check": {
              "activities": {
                "_tag": "ok",
              },
              "activity_records": {
                "_tag": "ok",
              },
              "attributes": {
                "_tag": "ok",
              },
              "call_recordings": {
                "_tag": "ok",
              },
              "comments": {
                "_tag": "ok",
              },
              "companies": {
                "_tag": "ok",
              },
              "custom_object_records": {
                "_tag": "ok",
              },
              "deals": {
                "_tag": "ok",
              },
              "list_entries": {
                "_tag": "ok",
              },
              "lists": {
                "_tag": "ok",
              },
              "meetings": {
                "_tag": "ok",
              },
              "notes": {
                "_tag": "ok",
              },
              "objects": {
                "_tag": "ok",
              },
              "people": {
                "_tag": "ok",
              },
              "select_options": {
                "_tag": "ok",
              },
              "statuses": {
                "_tag": "ok",
              },
              "tasks": {
                "_tag": "ok",
              },
              "users": {
                "_tag": "ok",
              },
              "views": {
                "_tag": "ok",
              },
              "webhooks": {
                "_tag": "ok",
              },
              "workspace_members": {
                "_tag": "ok",
              },
              "workspaces": {
                "_tag": "ok",
              },
            },
            "rows": {
              "activities": 1,
              "activity_records": 1,
              "attributes": 107,
              "call_recordings": 1,
              "comments": 3,
              "companies": 11,
              "custom_object_records": 1,
              "deals": 2,
              "list_entries": 2,
              "lists": 1,
              "meetings": 2,
              "notes": 2,
              "objects": 6,
              "people": 3,
              "select_options": 195,
              "statuses": 7,
              "tasks": 2,
              "users": 1,
              "views": 9,
              "webhooks": 1,
              "workspace_members": 1,
              "workspaces": 1,
            },
          }
        `);
      }),
    600_000,
  );
});
