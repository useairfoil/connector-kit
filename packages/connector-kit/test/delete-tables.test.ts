import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { CatalogManager } from "@useairfoil/api";
import { TestEngine } from "@useairfoil/testing";
import { ConfigProvider, Effect, Schema } from "effect";
import { Command } from "effect/cli";
import { FetchHttpClient } from "effect/http";

import { makeDeleteTablesCommand } from "../src/connector-app";
import { layerMemory, StateStore } from "../src/state-store";

const tableSchema = {
  type: "struct" as const,
  fields: [{ id: 1, name: "id", type: "double" as const, required: false }],
};

describe("delete-tables command", () => {
  it.live(
    "deletes only bound tables and their state, and reruns cleanly",
    () =>
      Effect.gen(function* () {
        const engine = yield* TestEngine.Instance;
        const uri = yield* engine.uri;
        const manager = yield* CatalogManager.make({ engineUri: uri });
        const catalogId = "0196f8f0-0000-7000-8000-000000000040";
        yield* manager.createCatalog({
          id: catalogId,
          rest: { uri: yield* engine.icebergRestUri, warehouse: "s3://default-catalog" },
        });

        const catalog = yield* manager.getIcebergCatalog(catalogId);
        yield* catalog.createNamespaceIfNotExists({ namespace: ["delete"] });
        for (const name of ["events", "kept"]) {
          yield* catalog.createTable(
            { namespace: ["delete"] },
            { name, schema: tableSchema, properties: { "format-version": "3" } },
          );
        }

        const state = yield* StateStore;
        for (const resource of ["events", "kept"]) {
          yield* state.setChangesState(resource, { cursor: "next-page" });
          yield* state.setResourceError(resource, "backfill", "fetch");
        }

        const run = Command.runWith(
          makeDeleteTablesCommand({ events: Schema.Unknown, kept: Schema.Unknown }),
          { version: "1.0.0", renderErrors: false },
        )(["--retry-interval", "1 millis", "--retries", "0"]).pipe(
          Effect.provide(NodeServices.layer),
          Effect.provide(
            ConfigProvider.layer(
              ConfigProvider.fromUnknown({
                ENGINE_URI: uri,
                AIRFOIL_CATALOG: catalogId,
                AIRFOIL_TABLE_BINDINGS: JSON.stringify({
                  events: { namespace: ["delete"], name: "events" },
                }),
              }),
            ),
          ),
        );

        yield* run;

        const missing = yield* catalog
          .loadTable({ namespace: ["delete"], name: "events" })
          .pipe(Effect.flip);
        expect(missing.status).toBe(404);
        expect(yield* state.getResourceState("events")).toBeUndefined();

        yield* catalog.loadTable({ namespace: ["delete"], name: "kept" });
        expect(yield* state.getResourceState("kept")).toBeDefined();

        yield* run;
      }).pipe(
        Effect.provide(layerMemory),
        Effect.provide(FetchHttpClient.layer),
        Effect.provide(TestEngine.container),
        Effect.scoped,
      ),
    { timeout: 120_000 },
  );
});
