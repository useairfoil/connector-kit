import { expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { LinkedInAdsConnector } from "../src/index";
import { connectorLayer, makeFakeClient } from "./helpers";

const now = new Date("2026-12-17T00:00:00.000Z");

// Only group rows count toward the size, so 1 byte writes the setup tables and one chunk.
const groupTables = new Set<string>(demo.group.tables.map((table) => table.name));

const Row = Schema.Record(Schema.String, Schema.Unknown);
const isList = Schema.is(Schema.Array(Schema.String));

// [table, field, table the field points to]
const references = [
  ["ad_account_users", "account", "ad_accounts"],
  ["campaign_groups", "account", "ad_accounts"],
  ["campaigns", "campaignGroup", "campaign_groups"],
  ["creatives", "campaign", "campaigns"],
  ["creatives", "contentReference", "posts"],
  ["conversions", "campaigns", "campaigns"],
  ["campaign_group_analytics_daily", "campaignGroup", "campaign_groups"],
  ["campaign_analytics_daily", "campaign", "campaigns"],
  ["campaign_analytics_monthly", "campaign", "campaigns"],
  ["creative_analytics_daily", "creative", "creatives"],
  ["campaign_conversion_analytics_daily", "conversion", "conversions"],
  ["campaign_device_analytics_daily", "campaign", "campaigns"],
  ["campaign_placement_analytics_daily", "campaign", "campaigns"],
  ["account_analytics_daily", "account", "ad_accounts"],
  ["account_demographics_monthly", "account", "ad_accounts"],
] as const;

it.effect("writes every table with unique keys and links that resolve", () =>
  Effect.gen(function* () {
    const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
    yield* Demo.run(demo, { bytes: 1, seed: 42, now, groupsPerChunk: 30 }).pipe(
      Effect.provide(
        Layer.succeed(Ingestor.Ingestor)({
          ingest: (options) =>
            Ref.update(written, (all) => [...all, options]).pipe(
              Effect.as({
                rows: options.batch.rows.length,
                bytes: groupTables.has(options.resource) ? options.batch.rows.length : 0,
              }),
            ),
        }),
      ),
    );

    const tables = new Map<string, Array<Schema.Schema.Type<typeof Row>>>();
    for (const { resource, batch } of yield* Ref.get(written)) {
      const rows = tables.get(resource) ?? [];
      rows.push(...batch.rows.map((row) => Schema.decodeUnknownSync(Row)(row)));
      tables.set(resource, rows);
    }

    for (const table of [...demo.setup.tables, ...demo.group.tables]) {
      const keys = (tables.get(table.name) ?? []).map((row) => row.id);
      expect(keys.length, table.name).toBeGreaterThan(0);
      expect(new Set(keys).size, table.name).toBe(keys.length);
    }

    const missing = references.flatMap(([from, field, to]) => {
      const ids = new Set((tables.get(to) ?? []).map((row) => row.id));
      return (tables.get(from) ?? []).flatMap((row) => {
        const value = row[field];
        return (isList(value) ? value : [value])
          .filter((id) => !ids.has(id))
          .map((id) => `${from}.${field} ${String(id)}`);
      });
    });
    expect(missing).toEqual([]);
  }),
);

it.effect("uses the connector's tables", () =>
  Effect.gen(function* () {
    const { client } = yield* makeFakeClient(() => ({ elements: [] }));
    const connector = yield* LinkedInAdsConnector.LinkedInAdsConnector.pipe(
      Effect.provide(connectorLayer(client)),
    );
    const tables = [...demo.setup.tables, ...demo.group.tables];
    expect(tables.map((table) => table.name).toSorted()).toEqual(
      connector.resources.map((resource) => resource.name).toSorted(),
    );
    for (const table of tables) {
      const resource = connector.resources.find((item) => item.name === table.name);
      expect(table.rowSchema, table.name).toBe(resource?.rowSchema);
      expect(table.version, table.name).toBe(resource?.version);
    }
  }),
);
