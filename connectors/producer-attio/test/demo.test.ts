import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { CommentSchema, MeetingSchema, CallRecordingSchema } from "../src/schemas/activity";
import { CompanySchema, DealSchema, ListEntrySchema, PersonSchema } from "../src/schemas/records";
import { AttributeSchema, SelectOptionSchema, StatusSchema } from "../src/schemas/setup";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte, so this makes the setup and a few dozen companies.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });
  yield* Demo.run(demo, { bytes: 1000, seed: 42, now, groupsPerChunk: 50 }).pipe(
    Effect.provide(layer),
  );
  const batches = yield* Ref.get(written);
  const count = (name: string) =>
    batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows).length;
  const rows = <S extends Schema.Top>(name: string, schema: S) =>
    Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
      batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
    );
  return { count, rows };
});

const ids = (rows: ReadonlyArray<{ readonly id: string }>) => new Set(rows.map(({ id }) => id));
const targets = (values: ReadonlyMap<string, string>, slug: string): ReadonlyArray<string> =>
  Schema.decodeUnknownSync(
    Schema.fromJsonString(Schema.Array(Schema.Struct({ target_record_id: Schema.String }))),
  )(values.get(slug) ?? "[]").map(({ target_record_id }) => target_record_id);

describe("Attio demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { count, rows } = yield* generate;
      expect(Object.keys(tableSchemas).filter((name) => count(name) === 0)).toEqual([]);

      const attributes = ids(rows("attributes", AttributeSchema));
      for (const choice of [
        ...rows("select_options", SelectOptionSchema),
        ...rows("statuses", StatusSchema),
      ]) {
        expect(attributes.has(choice.attribute_id)).toBe(true);
      }

      const companies = rows("companies", CompanySchema);
      const companyIds = ids(companies);
      const people = ids(rows("people", PersonSchema));
      expect(companyIds.size).toBe(companies.length);
      for (const company of companies) {
        expect(targets(company.values, "team").every((id) => people.has(id))).toBe(true);
      }
      for (const deal of rows("deals", DealSchema)) {
        expect(targets(deal.values, "associated_company").every((id) => companyIds.has(id))).toBe(
          true,
        );
        expect(deal.created_at <= now).toBe(true);
      }
      for (const entry of rows("list_entries", ListEntrySchema)) {
        expect(companyIds.has(entry.parent_record_id)).toBe(true);
      }
      for (const comment of rows("comments", CommentSchema)) {
        expect(companyIds.has(comment.record.record_id)).toBe(true);
      }
      const meetings = ids(rows("meetings", MeetingSchema));
      for (const recording of rows("call_recordings", CallRecordingSchema)) {
        expect(meetings.has(recording.meeting_id)).toBe(true);
      }

      expect(rows("deals", DealSchema)[0]).toMatchInlineSnapshot(`
        {
          "created_at": 2026-12-01T00:00:00.000Z,
          "id": "00000001-0012-4000-8a1c-5e2f7b9d0c3a",
          "object_id": "00000000-0003-4002-8a1c-5e2f7b9d0c3a",
          "readAt": 2026-12-01T00:00:00.000Z,
          "values": Map {
            "name" => "[{"active_from":"2026-12-01T00:00:00.000Z","active_until":null,"created_by_actor":{"type":"workspace-member","id":"00000000-0002-4000-8a1c-5e2f7b9d0c3a"},"value":"Crist, Mills and Wisozk annual plan","attribute_type":"text"}]",
            "stage" => "[{"active_from":"2026-12-01T00:00:00.000Z","active_until":null,"created_by_actor":{"type":"workspace-member","id":"00000000-0002-4000-8a1c-5e2f7b9d0c3a"},"status":{"id":{"workspace_id":"00000000-0001-4000-8a1c-5e2f7b9d0c3a","object_id":"00000000-0003-4002-8a1c-5e2f7b9d0c3a","attribute_id":"00000000-0008-400c-8a1c-5e2f7b9d0c3a","status_id":"00000000-0006-4000-8a1c-5e2f7b9d0c3a"},"title":"Lead","is_archived":false,"target_time_in_status":null,"celebration_enabled":false},"attribute_type":"status"}]",
            "owner" => "[{"active_from":"2026-12-01T00:00:00.000Z","active_until":null,"created_by_actor":{"type":"workspace-member","id":"00000000-0002-4000-8a1c-5e2f7b9d0c3a"},"referenced_actor_type":"workspace-member","referenced_actor_id":"00000000-0002-4003-8a1c-5e2f7b9d0c3a","attribute_type":"actor-reference"}]",
            "value" => "[{"active_from":"2026-12-01T00:00:00.000Z","active_until":null,"created_by_actor":{"type":"workspace-member","id":"00000000-0002-4000-8a1c-5e2f7b9d0c3a"},"currency_code":"USD","currency_value":16000,"attribute_type":"currency"}]",
            "associated_company" => "[{"active_from":"2026-12-01T00:00:00.000Z","active_until":null,"created_by_actor":{"type":"workspace-member","id":"00000000-0002-4000-8a1c-5e2f7b9d0c3a"},"target_object":"companies","target_record_id":"00000001-0010-4000-8a1c-5e2f7b9d0c3a","attribute_type":"record-reference"}]",
            "associated_people" => "[{"active_from":"2026-12-01T00:00:00.000Z","active_until":null,"created_by_actor":{"type":"workspace-member","id":"00000000-0002-4000-8a1c-5e2f7b9d0c3a"},"target_object":"people","target_record_id":"00000001-0011-4000-8a1c-5e2f7b9d0c3a","attribute_type":"record-reference"}]",
          },
          "web_url": "https://app.attio.com/northwind/deals/00000001-0012-4000-8a1c-5e2f7b9d0c3a",
        }
      `);
    }),
  );
});
