import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { EventSchema } from "../src/schemas/events";
import { ExperimentSchema, FlagSchema, FlagVersionSchema } from "../src/schemas/experiment";
import { EventTypeSchema } from "../src/schemas/taxonomy";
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
  yield* Demo.run(demo, { bytes: 600, seed: 42, now, groupsPerChunk: 2 }).pipe(
    Effect.provide(layer),
  );
  const batches = yield* Ref.get(written);
  const rows = <S extends Schema.Top>(name: string, schema: S) =>
    Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
      batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
    );
  return { rows };
});

describe("Amplitude demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { rows } = yield* generate;
      const events = rows("events", EventSchema);
      const eventTypes = new Set(rows("event_types", EventTypeSchema).map((row) => row.event_type));
      const flags = new Set(
        [...rows("flags", FlagSchema), ...rows("experiments", ExperimentSchema)].map(
          (row) => row.id,
        ),
      );

      for (const [name, schema] of Object.entries(tableSchemas)) {
        expect(rows(name, schema).length, name).toBeGreaterThan(0);
      }
      expect(new Set(events.map((row) => row.uuid)).size).toBe(events.length);
      for (const row of events) {
        expect(eventTypes.has(row.event_type), row.event_type).toBe(true);
        expect(row.server_upload_time <= now).toBe(true);
      }
      for (const row of rows("flag_versions", FlagVersionSchema)) {
        expect(flags.has(row.flag_id)).toBe(true);
      }
      expect({
        events: events.length,
        users: new Set(events.map((row) => row.user_id)).size,
      }).toMatchInlineSnapshot(`
        {
          "events": 256,
          "users": 22,
        }
      `);
    }),
  );
});
