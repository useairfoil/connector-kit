import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { AtsApplicationSchema, AtsJobSchema } from "../src/schemas/ats";
import { PaymentBreakdownSchema, PaymentSchema, InvoiceSchema } from "../src/schemas/finance";
import { PayrollCycleSchema, GrossToNetSchema } from "../src/schemas/payroll";
import { ContractSchema, PersonSchema } from "../src/schemas/workforce";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte, so 3000 bytes is a few hundred workers. That is
// enough for the rare tables, such as off-cycle payments, to get rows.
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

describe("Deel demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { count, rows } = yield* generate;
      const contracts = rows("contracts", ContractSchema);
      const contractIds = new Set(contracts.map((contract) => contract.id));
      const invoices = new Set(rows("invoices", InvoiceSchema).map((invoice) => invoice.id));
      const payments = new Set(rows("payments", PaymentSchema).map((payment) => payment.id));
      const cycles = new Set(rows("payroll_cycles", PayrollCycleSchema).map((cycle) => cycle.id));
      const jobs = new Set(rows("ats_jobs", AtsJobSchema).map((job) => job.id));

      expect(Object.keys(tableSchemas).filter((name) => count(name) === 0)).toEqual([]);
      expect(contractIds.size).toBe(contracts.length);
      expect(count("people")).toBe(contracts.length);
      for (const breakdown of rows("payment_breakdowns", PaymentBreakdownSchema)) {
        expect(payments.has(breakdown.payment_id)).toBe(true);
        expect(invoices.has(breakdown.invoice_id ?? "")).toBe(true);
        expect(contractIds.has(breakdown.contract_id ?? "")).toBe(true);
      }
      for (const line of rows("payroll_gross_to_net", GrossToNetSchema)) {
        expect(cycles.has(line.cycle_id)).toBe(true);
        expect(contractIds.has(line.contract_oid ?? "")).toBe(true);
      }
      for (const application of rows("ats_applications", AtsApplicationSchema)) {
        expect(jobs.has(application.job?.id ?? "")).toBe(true);
      }
      expect(rows("people", PersonSchema)[0]).toMatchInlineSnapshot(`
        {
          "client_legal_entity": {
            "id": "8c1f8a52-6f0e-4a8e-9b0e-1d2c3a4b5c01",
            "name": "Northwind Labs Inc.",
          },
          "country": "PL",
          "created_at": 2026-09-12T00:00:00.000Z,
          "department": {
            "id": "d3e4f5a6-0001-4b7c-8d9e-0f1a2b3c4d02",
            "name": "Design",
          },
          "direct_manager": {
            "first_name": "Priya",
            "id": "c0a1b2c3-0002-4d5e-9f00-112233445503",
            "last_name": "Raman",
            "work_email": "priya@northwind.example",
          },
          "emails": [
            {
              "type": "work",
              "value": "evalyn_shanahan11@northwind.example",
            },
            {
              "type": "personal",
              "value": "evalyn.shanahan@mail.example",
            },
          ],
          "first_name": "Evalyn",
          "full_name": "Evalyn Shanahan",
          "hiring_status": "active",
          "hiring_type": "contractor",
          "id": "5d7fa2a5-a12d-43d4-aab8-4304afdcca4e",
          "job_title": "Product Designer",
          "last_name": "Shanahan",
          "readAt": 2026-12-01T00:00:00.000Z,
          "seniority": "Mid (Individual Contributor Level 2)",
          "start_date": "2026-10-03",
          "updated_at": 2026-09-14T00:00:00.000Z,
          "worker_id": "2400000",
        }
      `);
    }),
  );
});
