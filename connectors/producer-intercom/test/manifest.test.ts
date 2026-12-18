import { expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { manifest } from "../src/manifest";
import { tableSchemas } from "../src/tables";
import { makeConnector } from "./helpers";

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
    const { connector, resource } = yield* makeConnector(() => []);
    const subscribed = new Set(manifest.webhook.events.map(({ resource }) => resource));

    expect(connector.resources.map(({ name }) => name)).toEqual(
      manifest.resources.map(({ name }) => name),
    );
    for (const { name, capabilities } of manifest.resources) {
      const defined = resource(name);
      expect(defined?.rowSchema, name).toBe(tableSchemas[name]);
      expect(capabilities, name).toEqual([
        ...(defined?.backfill ? ["backfill"] : []),
        ...(defined?.changes ? ["changes"] : []),
        ...(subscribed.has(name) ? ["webhook"] : []),
      ]);
      expect(defined?.webhook !== undefined, name).toBe(subscribed.has(name));
    }
  }),
);
