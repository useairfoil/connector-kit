import { assert, describe, expect, it } from "@effect/vitest";
import { ConnectorApp } from "@useairfoil/connector-kit";
import { ConfigProvider, Effect, Layer, Ref } from "effect";

import type { TemplateApiClientService } from "../src/api";

import { demo } from "../src/demo";
import { TemplateApiClient, TemplateConnector } from "../src/index";
import { tableSchemas } from "../src/tables";

describe("producer-template configuration checks", () => {
  it.effect("performs a one-item list check", () =>
    Effect.gen(function* () {
      const requests = yield* Ref.make<ReadonlyArray<{ path: string; limit: number }>>([]);
      const api: TemplateApiClientService = {
        fetchList: (_schema, path, options) =>
          Ref.update(requests, (current) => [...current, { path, limit: options.limit }]).pipe(
            Effect.as({ items: [], hasMore: false }),
          ),
      };
      const connectorLayer = Layer.effect(TemplateConnector.TemplateConnector)(
        TemplateConnector.TemplateConfigDef.config.pipe(
          Effect.flatMap(TemplateConnector.make),
          Effect.provideService(TemplateApiClient.TemplateApiClient, api),
        ),
      );

      const result = yield* ConnectorApp.check(
        TemplateConnector.TemplateConnector,
        connectorLayer,
        { resources: ["posts"] },
      );

      expect(result).toEqual({ posts: { _tag: "ok" } });
      expect(yield* Ref.get(requests)).toEqual([{ path: "/posts", limit: 1 }]);

      const connector = yield* TemplateConnector.TemplateConnector.pipe(
        Effect.provide(connectorLayer),
      );

      expect(Object.keys(tableSchemas)).toEqual(
        connector.resources.map((resource) => resource.name),
      );

      for (const resource of connector.resources) {
        expect(tableSchemas[resource.name]).toBe(resource.rowSchema);
      }

      const demoTables = [...demo.setup.tables, ...demo.group.tables];

      expect(demoTables.map((table) => table.name).toSorted()).toEqual(
        Object.keys(tableSchemas).toSorted(),
      );

      for (const table of demoTables) {
        const resource = connector.resources.find((item) => item.name === table.name);
        expect(table.rowSchema).toBe(resource?.rowSchema);
        expect(table.version).toBe(resource?.version);
      }
    }).pipe(
      Effect.provide(
        ConfigProvider.layer(
          ConfigProvider.fromUnknown({
            TEMPLATE_API_BASE_URL: "https://example.test",
            TEMPLATE_WEBHOOK_SECRET: "secret",
          }),
        ),
      ),
    ),
  );

  it.effect("reads the newest page for changes and returns a time cursor", () =>
    Effect.gen(function* () {
      const [posts] = yield* TemplateConnector.resources.pipe(
        Effect.provideService(TemplateApiClient.TemplateApiClient, {
          fetchList: () => Effect.succeed({ items: [], hasMore: false }),
        }),
      );

      assert(posts.changes !== undefined);
      const result = yield* posts.changes.fetch({ cursor: "1970-01-01T00:00:00.000Z" });

      expect(result.rows).toEqual([]);
      expect(Number.isNaN(Date.parse(String(result.cursor)))).toBe(false);
    }),
  );
});
