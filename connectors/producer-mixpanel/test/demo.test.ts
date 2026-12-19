import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { CohortMemberSchema, CohortSchema } from "../src/schemas/cohorts";
import { EventSchema } from "../src/schemas/events";
import { GroupProfileSchema, UserProfileSchema } from "../src/schemas/profiles";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte, so this writes the setup and a few groups.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });
  yield* Demo.run(demo, { bytes: 300, seed: 42, now, groupsPerChunk: 2 }).pipe(
    Effect.provide(layer),
  );
  const batches = yield* Ref.get(written);
  const rows = <S extends Schema.Top>(name: string, schema: S) =>
    Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
      batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
    );
  return { rows };
});

describe("Mixpanel demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { rows } = yield* generate;
      const events = rows("events", EventSchema);
      const users = new Set(rows("user_profiles", UserProfileSchema).map((row) => row.distinct_id));
      const cohorts = new Set(rows("cohorts", CohortSchema).map((row) => row.id));
      const companies = new Set(
        rows("group_profiles", GroupProfileSchema).map((row) => row.group_id),
      );

      for (const [name, schema] of Object.entries(tableSchemas)) {
        expect(rows(name, schema).length, name).toBeGreaterThan(0);
      }
      expect(new Set(events.map((row) => row.id)).size).toBe(events.length);
      for (const row of events) {
        expect(users.has(row.distinct_id ?? "")).toBe(true);
        expect(companies.has(row.properties.get("company_id") ?? "")).toBe(true);
        expect(row.processed_at <= now).toBe(true);
      }
      for (const row of rows("cohort_members", CohortMemberSchema)) {
        expect(cohorts.has(row.cohort_id)).toBe(true);
        expect(users.has(row.distinct_id)).toBe(true);
      }
      expect({ events: events.length, users: users.size, companies: companies.size })
        .toMatchInlineSnapshot(`
          {
            "companies": 8,
            "events": 206,
            "users": 26,
          }
        `);
    }),
  );
});
