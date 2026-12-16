import { expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect, Option } from "effect";

import { XeroClient, XeroConnector } from "../src/index";
import { manifest } from "../src/manifest";
import { tableSchemas } from "../src/tables";

it.effect("uses table descriptions in the manifest", () =>
  Effect.gen(function* () {
    for (const resource of manifest.resources) {
      const schema = tableSchemas[resource.name];
      expect(schema).toBeDefined();
      const table = yield* Iceberg.makeCreateTableRequest(schema, {
        name: resource.name,
      });
      expect(resource.description).toBeTruthy();
      expect(resource.description).toBe(table.properties?.comment);
    }
    expect(JSON.parse(JSON.stringify(manifest))).toEqual(manifest);
  }),
);

// Nothing else links the manifest to the connector, so a wrong list passes CI.
it.effect("lists the same resources and capabilities as the connector", () =>
  Effect.gen(function* () {
    const connector = yield* XeroConnector.make({ webhookKey: Option.none() }).pipe(
      Effect.provideService(XeroClient.XeroClient, { get: () => Effect.die("not called") }),
    );
    const resource = (name: string) => connector.resources.find((item) => item.name === name);

    expect(manifest.resources.map(({ name }) => name)).toEqual(Object.keys(tableSchemas));
    for (const { name, capabilities } of manifest.resources) {
      const defined = resource(name);
      expect(defined?.rowSchema).toBe(tableSchemas[name]);
      expect(capabilities).toEqual([
        ...(defined?.backfill ? ["backfill"] : []),
        ...(defined?.changes ? ["changes"] : []),
        ...(defined?.webhook ? ["webhook"] : []),
      ]);
    }
  }),
);
