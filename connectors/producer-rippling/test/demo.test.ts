import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { IdOnly } from "../src/resources/shared";
import { DeviceSchema } from "../src/schemas/it";
import { SupergroupMemberSchema } from "../src/schemas/organization";
import { CandidateApplicationSchema, HeadcountPositionSchema } from "../src/schemas/recruiting";
import { CardTransactionSchema } from "../src/schemas/spend";
import { LeaveRequestSchema, TimeEntrySchema } from "../src/schemas/time";
import { CompensationSchema, JobAssignmentSchema, WorkerSchema } from "../src/schemas/workforce";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte, so 3000 bytes is about a hundred workers. That is
// enough for the rare tables, such as bills, to get rows.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });
  yield* Demo.run(demo, { bytes: 3000, seed: 42, now, groupsPerChunk: 100 }).pipe(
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

describe("Rippling demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { count, rows } = yield* generate;
      const workers = rows("workers", WorkerSchema);
      const links = (values: ReadonlyArray<string | null | undefined>, target: string) => {
        const ids = new Set(rows(target, IdOnly).map(({ id }) => id));
        const missing = values.filter((id) => id != null && !ids.has(id));
        return missing.length === 0 ? "ok" : `${missing.length} missing`;
      };

      expect(Object.keys(tableSchemas).filter((name) => count(name) === 0)).toEqual([]);
      expect({
        "workers.manager_id": links(
          workers.map((row) => row.manager_id),
          "workers",
        ),
        "workers.department_id": links(
          workers.map((row) => row.department_id),
          "departments",
        ),
        "workers.legal_entity_id": links(
          workers.map((row) => row.legal_entity_id),
          "legal_entities",
        ),
        "workers.user_id": links(
          workers.map((row) => row.user_id),
          "users",
        ),
        "compensations.worker_id": links(
          rows("compensations", CompensationSchema).map((row) => row.worker_id),
          "workers",
        ),
        "job_assignments.job_code_id": links(
          rows("job_assignments", JobAssignmentSchema).map((row) => row.job_code_id),
          "job_codes",
        ),
        "time_entries.time_card_id": links(
          rows("time_entries", TimeEntrySchema).map((row) => row.time_card_id),
          "time_cards",
        ),
        "leave_requests.leave_type_id": links(
          rows("leave_requests", LeaveRequestSchema).map((row) => row.leave_type_id),
          "leave_types",
        ),
        "supergroup_members.group_id": links(
          rows("supergroup_members", SupergroupMemberSchema).map((row) => row.group_id),
          "supergroups",
        ),
        "candidate_applications.candidate_id": links(
          rows("candidate_applications", CandidateApplicationSchema).map((row) => row.candidate_id),
          "candidates",
        ),
        "headcount_positions.job_requisition_id": links(
          rows("headcount_positions", HeadcountPositionSchema).map((row) => row.job_requisition_id),
          "job_requisitions",
        ),
        "card_transactions.vendor_id": links(
          rows("card_transactions", CardTransactionSchema).map((row) => row.vendor_id),
          "finance_vendors",
        ),
        "devices.worker_id": links(
          rows("devices", DeviceSchema).map((row) => row.worker_id),
          "workers",
        ),
      }).toMatchInlineSnapshot(`
        {
          "candidate_applications.candidate_id": "ok",
          "card_transactions.vendor_id": "ok",
          "compensations.worker_id": "ok",
          "devices.worker_id": "ok",
          "headcount_positions.job_requisition_id": "ok",
          "job_assignments.job_code_id": "ok",
          "leave_requests.leave_type_id": "ok",
          "supergroup_members.group_id": "ok",
          "time_entries.time_card_id": "ok",
          "workers.department_id": "ok",
          "workers.legal_entity_id": "ok",
          "workers.manager_id": "ok",
          "workers.user_id": "ok",
        }
      `);
      expect(workers[1]).toMatchInlineSnapshot(`
        {
          "business_partners_id": [],
          "compensation_id": "6569002a0000000000000064",
          "country": "US",
          "created_at": 2025-08-27T00:00:00.000Z,
          "custom_fields": "[{"id":"6569000b0000000000000000","name":"T-shirt size","type":"SELECT","value":"L"}]",
          "department_id": "656900030000000000000004",
          "employment_type_id": "656900090000000000000000",
          "end_date": null,
          "id": "656900280000000000000064",
          "is_manager": true,
          "job_function_id": "656900080000000000000003",
          "legal_entity_id": "656900020000000000000000",
          "level_id": "656900060000000000000001",
          "location": {
            "type": "WORK",
            "work_location_id": "6569000a0000000000000000",
          },
          "manager_id": "656900280000000000000000",
          "number": 1001,
          "overtime_exemption": "EXEMPT",
          "personal_email": "kaitlin.gerlach@mail.example",
          "start_date": "2025-09-10",
          "status": "ACTIVE",
          "teams_id": [
            "656900040000000000000000",
          ],
          "termination_details": null,
          "title": "People Partner",
          "updated_at": 2026-11-29T00:00:00.000Z,
          "user_id": "656900290000000000000064",
          "work_email": "kaitlin.gerlach1@lakeside.example",
        }
      `);
    }),
  );
});
