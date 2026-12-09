import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { ItemPriceSchema, ItemSchema } from "../src/schemas/catalog";
import { CustomerSchema } from "../src/schemas/customers";
import { InvoiceSchema } from "../src/schemas/invoices";
import { TransactionSchema } from "../src/schemas/payments";
import { SubscriptionSchema } from "../src/schemas/subscriptions";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte, so this writes the catalog and about a hundred customers.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });
  yield* Demo.run(demo, { bytes: 3000, seed: 42, now, groupsPerChunk: 20 }).pipe(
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

describe("Chargebee demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { count, rows } = yield* generate;
      const items = new Set(rows("items", ItemSchema).map((row) => row.id));
      const prices = rows("item_prices", ItemPriceSchema);
      const priceIds = new Set(prices.map((row) => row.id));
      const customers = rows("customers", CustomerSchema);
      const customerIds = new Set(customers.map((row) => row.id));
      const subscriptions = rows("subscriptions", SubscriptionSchema);
      const invoices = rows("invoices", InvoiceSchema);
      const invoiceIds = new Set(invoices.map((row) => row.id));

      expect(Object.keys(tableSchemas).filter((name) => count(name) === 0)).toEqual([]);
      expect(prices.every((row) => items.has(row.item_id ?? ""))).toBe(true);
      expect(subscriptions.every((row) => customerIds.has(row.customer_id))).toBe(true);
      expect(
        subscriptions.every((row) =>
          (row.subscription_items ?? []).every((item) => priceIds.has(item.item_price_id)),
        ),
      ).toBe(true);
      expect(invoices.every((row) => customerIds.has(row.customer_id))).toBe(true);
      expect(
        rows("transactions", TransactionSchema).every((row) =>
          (row.linked_invoices ?? []).every((link) => invoiceIds.has(link.invoice_id)),
        ),
      ).toBe(true);
      expect(customers[0]).toMatchInlineSnapshot(`
        {
          "_af_deleted": false,
          "allow_direct_debit": false,
          "auto_collection": "on",
          "billing_address": {
            "city": "Wendellfort",
            "company": "Mohr Group",
            "country": "US",
            "email": "edgardo.greenholt78@example.net",
            "first_name": "Edgardo",
            "last_name": "Greenholt",
            "line1": "414 Major Garden",
            "state": "California",
            "state_code": "CA",
            "validation_status": "not_validated",
            "zip": "98590",
          },
          "business_entity_id": "northwind-us",
          "channel": "web",
          "company": "Mohr Group",
          "created_at": 2026-10-18T00:00:00.000Z,
          "custom_fields": Map {
            "cf_industry" => "Software",
          },
          "email": "edgardo.greenholt78@example.net",
          "excess_payments": 0n,
          "first_name": "Edgardo",
          "id": "nWJB993RBH1YPdbbi",
          "last_name": "Greenholt",
          "locale": "en",
          "net_term_days": 0,
          "payment_method": {
            "gateway": "stripe",
            "gateway_account_id": "gw_northwind_stripe",
            "reference_id": "cus_h2Bv3hUe8uZfFL/pm_c2kogPmhx8N4ZLc0O",
            "status": "valid",
            "type": "card",
          },
          "phone": "(935) 739-9243",
          "pii_cleared": "active",
          "preferred_currency_code": "USD",
          "primary_payment_source_id": "pm_c2kogPmhx8N4ZLc0O",
          "promotional_credits": 0n,
          "refundable_credits": 0n,
          "resource_version": 2026-11-17T00:00:00.000Z,
          "taxability": "taxable",
          "unbilled_charges": 0n,
          "updated_at": 2026-11-17T00:00:00.000Z,
        }
      `);
    }),
  );
});
