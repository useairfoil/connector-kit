import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { canRun, readAll } from "./vcr";

// Recorded on the Demo Company (UK). Payroll there starts only after it is
// opened once in the web app; before that every call is 403.
describe.skipIf(!canRun("payroll-uk.vcr.test"))("Xero Payroll UK (vcr)", () => {
  it.live("checks every UK payroll table, backfills, then reads changes twice", () =>
    Effect.gen(function* () {
      expect(yield* readAll((name) => name.startsWith("payroll_uk_"))).toMatchInlineSnapshot(`
          {
            "check": {
              "payroll_uk_benefits": {
                "_tag": "ok",
              },
              "payroll_uk_deductions": {
                "_tag": "ok",
              },
              "payroll_uk_earnings_orders": {
                "_tag": "ok",
              },
              "payroll_uk_earnings_rates": {
                "_tag": "ok",
              },
              "payroll_uk_employee_leave": {
                "_tag": "ok",
              },
              "payroll_uk_employee_leave_balances": {
                "_tag": "ok",
              },
              "payroll_uk_employee_leave_types": {
                "_tag": "ok",
              },
              "payroll_uk_employee_pay_templates": {
                "_tag": "ok",
              },
              "payroll_uk_employee_tax": {
                "_tag": "ok",
              },
              "payroll_uk_employees": {
                "_tag": "ok",
              },
              "payroll_uk_leave_types": {
                "_tag": "ok",
              },
              "payroll_uk_pay_run_calendars": {
                "_tag": "ok",
              },
              "payroll_uk_pay_runs": {
                "_tag": "ok",
              },
              "payroll_uk_payslips": {
                "_tag": "ok",
              },
              "payroll_uk_reimbursements": {
                "_tag": "ok",
              },
              "payroll_uk_salary_and_wages": {
                "_tag": "ok",
              },
              "payroll_uk_settings": {
                "_tag": "ok",
              },
              "payroll_uk_statutory_leaves": {
                "_tag": "ok",
              },
              "payroll_uk_timesheets": {
                "_tag": "ok",
              },
            },
            "rows": {
              "payroll_uk_benefits": "0 backfilled, 1 changed, 0 changed again",
              "payroll_uk_deductions": "0 backfilled, 4 changed, 0 changed again",
              "payroll_uk_earnings_orders": "0 backfilled, 8 changed, 0 changed again",
              "payroll_uk_earnings_rates": "0 backfilled, 19 changed, 0 changed again",
              "payroll_uk_employee_leave": "0 backfilled, 1 changed, 0 changed again",
              "payroll_uk_employee_leave_balances": "0 backfilled, 2 changed, 0 changed again",
              "payroll_uk_employee_leave_types": "0 backfilled, 2 changed, 0 changed again",
              "payroll_uk_employee_pay_templates": "0 backfilled, 3 changed, 0 changed again",
              "payroll_uk_employee_tax": "0 backfilled, 3 changed, 0 changed again",
              "payroll_uk_employees": "0 backfilled, 3 changed, 0 changed again",
              "payroll_uk_leave_types": "0 backfilled, 17 changed, 0 changed again",
              "payroll_uk_pay_run_calendars": "0 backfilled, 3 changed, 0 changed again",
              "payroll_uk_pay_runs": "0 backfilled, 2 changed, 0 changed again",
              "payroll_uk_payslips": "0 backfilled, 2 changed, 0 changed again",
              "payroll_uk_reimbursements": "0 backfilled, 5 changed, 0 changed again",
              "payroll_uk_salary_and_wages": "0 backfilled, 3 changed, 0 changed again",
              "payroll_uk_settings": "0 backfilled, 1 changed, 0 changed again",
              "payroll_uk_statutory_leaves": "0 backfilled, 0 changed, 0 changed again",
              "payroll_uk_timesheets": "0 backfilled, 0 changed, 0 changed again",
            },
          }
        `);
    }),
  );
});
