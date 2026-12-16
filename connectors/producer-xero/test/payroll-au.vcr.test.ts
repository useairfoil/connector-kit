import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { canRun, readAll } from "./vcr";

// Recorded on the Demo Company (AU). Payroll there starts only after it is
// opened once in the web app; before that every call is 403.
describe.skipIf(!canRun("payroll-au.vcr.test"))("Xero Payroll AU (vcr)", () => {
  it.live("checks every AU payroll table, backfills, then reads changes twice", () =>
    Effect.gen(function* () {
      expect(yield* readAll((name) => name.startsWith("payroll_au_"))).toMatchInlineSnapshot(`
          {
            "check": {
              "payroll_au_deduction_types": {
                "_tag": "ok",
              },
              "payroll_au_earnings_rates": {
                "_tag": "ok",
              },
              "payroll_au_employees": {
                "_tag": "ok",
              },
              "payroll_au_leave_applications": {
                "_tag": "ok",
              },
              "payroll_au_leave_types": {
                "_tag": "ok",
              },
              "payroll_au_pay_runs": {
                "_tag": "ok",
              },
              "payroll_au_payroll_calendars": {
                "_tag": "ok",
              },
              "payroll_au_payslips": {
                "_tag": "ok",
              },
              "payroll_au_reimbursement_types": {
                "_tag": "ok",
              },
              "payroll_au_settings": {
                "_tag": "ok",
              },
              "payroll_au_super_funds": {
                "_tag": "ok",
              },
              "payroll_au_timesheets": {
                "_tag": "ok",
              },
            },
            "rows": {
              "payroll_au_deduction_types": "0 backfilled, 5 changed, 0 changed again",
              "payroll_au_earnings_rates": "0 backfilled, 12 changed, 0 changed again",
              "payroll_au_employees": "6 backfilled, 6 changed, 6 changed again",
              "payroll_au_leave_applications": "4 backfilled, 4 changed, 4 changed again",
              "payroll_au_leave_types": "0 backfilled, 9 changed, 0 changed again",
              "payroll_au_pay_runs": "9 backfilled, 9 changed, 9 changed again",
              "payroll_au_payroll_calendars": "2 backfilled, 2 changed, 2 changed again",
              "payroll_au_payslips": "21 backfilled, 21 changed, 21 changed again",
              "payroll_au_reimbursement_types": "0 backfilled, 2 changed, 0 changed again",
              "payroll_au_settings": "0 backfilled, 1 changed, 0 changed again",
              "payroll_au_super_funds": "2 backfilled, 2 changed, 2 changed again",
              "payroll_au_timesheets": "11 backfilled, 11 changed, 11 changed again",
            },
          }
        `);
    }),
  );
});
