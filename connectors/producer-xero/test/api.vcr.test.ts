import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { canRun, readAll } from "./vcr";

// Recorded on the Demo Company (Global). Its sample data has `UpdatedDateUTC`
// hours in the future, so contacts come back on every changes read.
describe.skipIf(!canRun("api.vcr.test"))("Xero API (vcr)", () => {
  it.live("checks every table, backfills, then reads changes twice", () =>
    Effect.gen(function* () {
      expect(yield* readAll((name) => !name.startsWith("payroll_"))).toMatchInlineSnapshot(`
        {
          "check": {
            "accounts": {
              "_tag": "ok",
            },
            "aged_report_cells": {
              "_tag": "ok",
            },
            "asset_settings": {
              "_tag": "ok",
            },
            "asset_types": {
              "_tag": "ok",
            },
            "assets": {
              "_tag": "ok",
            },
            "attachments": {
              "_tag": "ok",
            },
            "bank_transactions": {
              "_tag": "ok",
            },
            "bank_transfers": {
              "_tag": "ok",
            },
            "batch_payments": {
              "_tag": "ok",
            },
            "branding_themes": {
              "_tag": "ok",
            },
            "budgets": {
              "_tag": "ok",
            },
            "contact_groups": {
              "_tag": "ok",
            },
            "contacts": {
              "_tag": "ok",
            },
            "credit_notes": {
              "_tag": "ok",
            },
            "currencies": {
              "_tag": "ok",
            },
            "file_associations": {
              "_tag": "ok",
            },
            "files": {
              "_tag": "ok",
            },
            "folders": {
              "_tag": "ok",
            },
            "history": {
              "_tag": "ok",
            },
            "invoices": {
              "_tag": "ok",
            },
            "items": {
              "_tag": "ok",
            },
            "linked_transactions": {
              "_tag": "ok",
            },
            "manual_journals": {
              "_tag": "ok",
            },
            "organisation": {
              "_tag": "ok",
            },
            "overpayments": {
              "_tag": "ok",
            },
            "payments": {
              "_tag": "ok",
            },
            "prepayments": {
              "_tag": "ok",
            },
            "project_tasks": {
              "_tag": "ok",
            },
            "project_time_entries": {
              "_tag": "ok",
            },
            "project_users": {
              "_tag": "ok",
            },
            "projects": {
              "_tag": "ok",
            },
            "purchase_orders": {
              "_tag": "ok",
            },
            "quotes": {
              "_tag": "ok",
            },
            "repeating_invoices": {
              "_tag": "ok",
            },
            "report_cells": {
              "_tag": "ok",
            },
            "tax_rates": {
              "_tag": "ok",
            },
            "tax_reports": {
              "_tag": "ok",
            },
            "ten_ninety_nine": {
              "_tag": "error",
              "message": "Xero API returned 404 for /api.xro/2.0/Reports/TenNinetyNine",
            },
            "tracking_categories": {
              "_tag": "ok",
            },
            "users": {
              "_tag": "ok",
            },
          },
          "rows": {
            "accounts": "0 backfilled, 58 changed, 0 changed again",
            "aged_report_cells": "0 backfilled, 424 changed, 0 changed again",
            "asset_settings": "0 backfilled, 1 changed, 0 changed again",
            "asset_types": "0 backfilled, 2 changed, 0 changed again",
            "assets": "0 backfilled, 4 changed, 0 changed again",
            "attachments": "0 backfilled, 0 changed, 0 changed again",
            "bank_transactions": "48 backfilled, 0 changed, 0 changed again",
            "bank_transfers": "0 backfilled, 0 changed, 0 changed again",
            "batch_payments": "12 backfilled, 0 changed, 0 changed again",
            "branding_themes": "0 backfilled, 3 changed, 0 changed again",
            "budgets": "0 backfilled, 1 changed, 0 changed again",
            "contact_groups": "0 backfilled, 1 changed, 0 changed again",
            "contacts": "51 backfilled, 46 changed, 46 changed again",
            "credit_notes": "5 backfilled, 0 changed, 0 changed again",
            "currencies": "0 backfilled, 1 changed, 0 changed again",
            "file_associations": "0 backfilled, 0 changed, 0 changed again",
            "files": "0 backfilled, 0 changed, 0 changed again",
            "folders": "0 backfilled, 2 changed, 0 changed again",
            "history": "0 backfilled, 90 changed, 5 changed again",
            "invoices": "78 backfilled, 0 changed, 0 changed again",
            "items": "0 backfilled, 16 changed, 0 changed again",
            "linked_transactions": "0 backfilled, 0 changed, 0 changed again",
            "manual_journals": "0 backfilled, 0 changed, 0 changed again",
            "organisation": "0 backfilled, 1 changed, 0 changed again",
            "overpayments": "0 backfilled, 0 changed, 0 changed again",
            "payments": "61 backfilled, 0 changed, 0 changed again",
            "prepayments": "0 backfilled, 0 changed, 0 changed again",
            "project_tasks": "0 backfilled, 15 changed, 0 changed again",
            "project_time_entries": "0 backfilled, 18 changed, 0 changed again",
            "project_users": "0 backfilled, 2 changed, 0 changed again",
            "projects": "0 backfilled, 4 changed, 0 changed again",
            "purchase_orders": "7 backfilled, 7 changed, 0 changed again",
            "quotes": "3 backfilled, 3 changed, 0 changed again",
            "repeating_invoices": "0 backfilled, 5 changed, 0 changed again",
            "report_cells": "563 backfilled, 3222 changed, 3222 changed again",
            "tax_rates": "0 backfilled, 8 changed, 0 changed again",
            "tax_reports": "0 backfilled, 0 changed, 0 changed again",
            "tracking_categories": "0 backfilled, 1 changed, 0 changed again",
            "users": "0 backfilled, 1 changed, 0 changed again",
          },
        }
      `);
    }),
  );
});
