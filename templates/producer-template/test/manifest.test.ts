import { expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { TemplateApiClient, TemplateConnector } from "../src/index";
import { manifest } from "../src/manifest";
import { tableSchemas } from "../src/tables";

it.effect("uses table descriptions in the manifest", () =>
  Effect.gen(function* () {
    for (const resource of manifest.resources) {
      const schema = tableSchemas[resource.name];
      expect(schema).toBeDefined();
      const table = yield* Iceberg.makeCreateTableRequest(schema, { name: resource.name });
      expect(resource.description).toBeTruthy();
      expect(resource.description).toBe(table.properties?.comment);
    }
    expect(JSON.parse(JSON.stringify(manifest))).toEqual(manifest);
  }),
);

// Nothing else links the manifest to the connector, so a wrong list passes CI.
it.effect("lists the same resources and capabilities as the connector", () =>
  Effect.gen(function* () {
    const resources = yield* TemplateConnector.resources.pipe(
      Effect.provideService(TemplateApiClient.TemplateApiClient, {
        fetchList: () => Effect.succeed({ items: [], hasMore: false }),
      }),
    );

    expect(manifest.resources.map(({ name, capabilities }) => ({ name, capabilities }))).toEqual(
      resources.map((resource) => ({
        name: resource.name,
        capabilities: [
          ...(resource.backfill ? ["backfill"] : []),
          ...(resource.changes ? ["changes"] : []),
          ...(resource.webhook ? ["webhook"] : []),
        ],
      })),
    );
  }),
);
