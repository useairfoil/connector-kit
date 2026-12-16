import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { ContactSchema } from "../src/schemas/contacts";
import { InvoiceSchema } from "../src/schemas/invoices";
import { PaymentSchema } from "../src/schemas/payments";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte. The setup has about 900 rows, so 1,000 bytes adds
// one chunk of groups.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({
          rows: options.batch.rows.length,
          bytes: options.batch.rows.length,
        }),
      ),
  });
  yield* Demo.run(demo, {
    bytes: 1_000,
    seed: 42,
    now,
    groupsPerChunk: 100,
  }).pipe(Effect.provide(layer));
  const batches = yield* Ref.get(written);
  const rows = <S extends Schema.Top>(name: string, schema: S) =>
    Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
      batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
    );
  return { rows };
});

describe("Xero demo", () => {
  it.effect("writes valid rows that link to each other", () =>
    Effect.gen(function* () {
      const { rows } = yield* generate;
      const counts = Object.fromEntries(
        Object.entries(tableSchemas).map(([name, schema]) => [name, rows(name, schema).length]),
      );
      const contacts = new Set(rows("contacts", ContactSchema).map((row) => row.ContactID));
      const invoices = rows("invoices", InvoiceSchema);
      const invoiceIds = new Set(invoices.map((row) => row.InvoiceID));
      const payments = rows("payments", PaymentSchema);

      // A UK org has no AU or NZ payroll, and no US 1099 report.
      expect(
        Object.keys(counts).filter(
          (name) => counts[name] === 0 && !/^payroll_(au|nz)_|^ten_ninety_nine$/.test(name),
        ),
      ).toEqual([]);
      expect(invoiceIds.size).toBe(invoices.length);
      expect(invoices.every((row) => contacts.has(row.Contact?.ContactID ?? ""))).toBe(true);
      expect(payments.every((row) => invoiceIds.has(row.Invoice?.InvoiceID ?? ""))).toBe(true);
    }),
  );
});
