import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { AclRuleSchema } from "../src/schemas/acl";
import { CalendarSchema } from "../src/schemas/calendars";
import { EventInstanceSchema, EventSchema } from "../src/schemas/events";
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
  yield* Demo.run(demo, { bytes: 500, seed: 42, now, groupsPerChunk: 2 }).pipe(
    Effect.provide(layer),
  );
  const batches = yield* Ref.get(written);
  const rows = <S extends Schema.Top>(name: string, schema: S) =>
    Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
      batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
    );
  return { rows };
});

describe("Google Calendar demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { rows } = yield* generate;
      const calendars = new Set(rows("calendars", CalendarSchema).map((row) => row.id));
      const events = rows("events", EventSchema);
      const instances = rows("event_instances", EventInstanceSchema);
      const eventIds = new Set(events.map((row) => row.eventId));

      for (const [name, schema] of Object.entries(tableSchemas)) {
        expect(rows(name, schema).length, name).toBeGreaterThan(0);
      }
      expect(new Set(events.map((row) => row.id)).size).toBe(events.length);
      expect(new Set(instances.map((row) => row.id)).size).toBe(instances.length);
      for (const row of [...events, ...instances, ...rows("acl_rules", AclRuleSchema)]) {
        expect(calendars.has(row.calendarId)).toBe(true);
      }
      for (const row of instances) {
        expect(eventIds.has(row.recurringEventId ?? row.eventId)).toBe(true);
        expect(row.version <= now).toBe(true);
      }
      expect({
        events: events.length,
        instances: instances.length,
        deleted: events.filter((row) => row._af_deleted).length,
        skipped: instances.filter((row) => row._af_deleted).length,
      }).toMatchInlineSnapshot(`
        {
          "deleted": 4,
          "events": 144,
          "instances": 500,
          "skipped": 12,
        }
      `);
    }),
  );
});
