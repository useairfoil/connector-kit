import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { CustomerSchema } from "../src/schemas/customers";
import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-chargebee Iceberg schemas", () => {
  it.effect("compiles every table with its key", () =>
    Effect.gen(function* () {
      const keys = yield* Effect.forEach(Object.entries(tableSchemas), ([name, schema]) =>
        compile(name, schema).pipe(
          Effect.map(({ schema }) =>
            schema.fields
              .filter((field) => schema["identifier-field-ids"]?.includes(field.id))
              .map((field) => `${name}.${field.name}`),
          ),
        ),
      );

      expect(keys.flat()).toMatchInlineSnapshot(`
        [
          "customers.id",
          "payment_sources.id",
          "promotional_credits.id",
          "comments.id",
          "subscriptions.id",
          "usages.id",
          "unbilled_charges.id",
          "gifts.id",
          "omnichannel_subscriptions.id",
          "invoices.id",
          "credit_notes.id",
          "einvoices.id",
          "quotes.id",
          "orders.id",
          "transactions.id",
          "disputes.id",
          "payment_schedules.id",
          "items.id",
          "item_prices.id",
          "item_families.id",
          "price_variants.id",
          "price_ramps.id",
          "products.id",
          "attached_items.id",
          "differential_prices.id",
          "features.id",
          "item_entitlements.id",
          "currencies.id",
          "business_entities.id",
          "plans.id",
          "addons.id",
          "coupons.id",
          "coupon_sets.id",
          "coupon_codes.code",
          "events.id",
        ]
      `);
    }),
  );

  it.effect("compiles customers with the Iceberg types", () =>
    Effect.gen(function* () {
      const { schema } = yield* compile("customers", CustomerSchema);

      expect(
        schema.fields.map(
          ({ name, required, type }) =>
            `${name}${required ? "" : "?"}: ${typeof type === "string" ? type : type.type}`,
        ),
      ).toMatchInlineSnapshot(`
        [
          "id: string",
          "first_name?: string",
          "last_name?: string",
          "email?: string",
          "phone?: string",
          "company?: string",
          "vat_number?: string",
          "auto_collection?: string",
          "offline_payment_method?: string",
          "net_term_days?: double",
          "vat_number_validated_time?: timestamptz",
          "vat_number_status?: string",
          "allow_direct_debit?: boolean",
          "is_location_valid?: boolean",
          "created_at?: timestamptz",
          "created_from_ip?: string",
          "exemption_details?: string",
          "taxability?: string",
          "entity_code?: string",
          "exempt_number?: string",
          "updated_at?: timestamptz",
          "locale?: string",
          "billing_date?: double",
          "billing_month?: double",
          "billing_date_mode?: string",
          "billing_day_of_week?: string",
          "billing_day_of_week_mode?: string",
          "pii_cleared?: string",
          "auto_close_invoices?: boolean",
          "channel?: string",
          "active_id?: string",
          "fraud_flag?: string",
          "primary_payment_source_id?: string",
          "backup_payment_source_id?: string",
          "invoice_notes?: string",
          "business_entity_id?: string",
          "preferred_currency_code?: string",
          "promotional_credits?: long",
          "unbilled_charges?: long",
          "refundable_credits?: long",
          "excess_payments?: long",
          "is_einvoice_enabled?: boolean",
          "einvoicing_method?: string",
          "meta_data?: string",
          "registered_for_gst?: boolean",
          "consolidated_invoicing?: boolean",
          "customer_type?: string",
          "business_customer_without_vat_number?: boolean",
          "client_profile_id?: string",
          "use_default_hierarchy_settings?: boolean",
          "vat_number_prefix?: string",
          "entity_identifier_scheme?: string",
          "entity_identifier_standard?: string",
          "brand_id?: string",
          "billing_address?: struct",
          "referral_urls?: list",
          "contacts?: list",
          "payment_method?: struct",
          "balances?: list",
          "entity_identifiers?: list",
          "tax_providers_fields?: list",
          "relationship?: struct",
          "parent_account_access?: struct",
          "child_account_access?: struct",
          "resource_version?: timestamptz",
          "custom_fields?: map",
          "_af_deleted?: boolean",
        ]
      `);
    }),
  );
});
