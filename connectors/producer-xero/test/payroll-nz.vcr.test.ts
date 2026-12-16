import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { canRun, readAll } from "./vcr";

// Recorded on the Demo Company (NZ). Payroll there starts only after it is
// opened once in the web app; before that every call is 403.
describe.skipIf(!canRun("payroll-nz.vcr.test"))("Xero Payroll NZ (vcr)", () => {
  it.live("checks every NZ payroll table, backfills, then reads changes twice", () =>
    Effect.gen(function* () {
      expect(yield* readAll((name) => name.startsWith("payroll_nz_"))).toMatchInlineSnapshot(`
          {
            "check": {
              "payroll_nz_deductions": {
                "_tag": "ok",
              },
              "payroll_nz_earnings_rates": {
                "_tag": "ok",
              },
              "payroll_nz_employee_leave": {
                "_tag": "ok",
              },
              "payroll_nz_employee_leave_balances": {
                "_tag": "ok",
              },
              "payroll_nz_employee_leave_types": {
                "_tag": "ok",
              },
              "payroll_nz_employee_opening_balances": {
                "_tag": "ok",
              },
              "payroll_nz_employee_pay_templates": {
                "_tag": "ok",
              },
              "payroll_nz_employee_tax": {
                "_tag": "ok",
              },
              "payroll_nz_employee_working_patterns": {
                "_tag": "ok",
              },
              "payroll_nz_employees": {
                "_tag": "ok",
              },
              "payroll_nz_leave_types": {
                "_tag": "ok",
              },
              "payroll_nz_pay_run_calendars": {
                "_tag": "ok",
              },
              "payroll_nz_pay_runs": {
                "_tag": "ok",
              },
              "payroll_nz_payslips": {
                "_tag": "ok",
              },
              "payroll_nz_reimbursements": {
                "_tag": "ok",
              },
              "payroll_nz_salary_and_wages": {
                "_tag": "ok",
              },
              "payroll_nz_settings": {
                "_tag": "ok",
              },
              "payroll_nz_statutory_deductions": {
                "_tag": "ok",
              },
              "payroll_nz_superannuations": {
                "_tag": "ok",
              },
              "payroll_nz_timesheets": {
                "_tag": "ok",
              },
            },
            "rows": {
              "payroll_nz_deductions": "0 backfilled, 4 changed, 0 changed again",
              "payroll_nz_earnings_rates": "0 backfilled, 15 changed, 0 changed again",
              "payroll_nz_employee_leave": "0 backfilled, 4 changed, 0 changed again",
              "payroll_nz_employee_leave_balances": "0 backfilled, 29 changed, 0 changed again",
              "payroll_nz_employee_leave_types": "0 backfilled, 29 changed, 0 changed again",
              "payroll_nz_employee_opening_balances": "0 backfilled, 134 changed, 0 changed again",
              "payroll_nz_employee_pay_templates": "0 backfilled, 8 changed, 0 changed again",
              "payroll_nz_employee_tax": "0 backfilled, 8 changed, 0 changed again",
              "payroll_nz_employee_working_patterns": "0 backfilled, 0 changed, 0 changed again",
              "payroll_nz_employees": "0 backfilled, 8 changed, 0 changed again",
              "payroll_nz_leave_types": "0 backfilled, 14 changed, 0 changed again",
              "payroll_nz_pay_run_calendars": "0 backfilled, 2 changed, 0 changed again",
              "payroll_nz_pay_runs": "0 backfilled, 19 changed, 0 changed again",
              "payroll_nz_payslips": "0 backfilled, 84 changed, 0 changed again",
              "payroll_nz_reimbursements": "0 backfilled, 3 changed, 0 changed again",
              "payroll_nz_salary_and_wages": "0 backfilled, 6 changed, 0 changed again",
              "payroll_nz_settings": "0 backfilled, 1 changed, 0 changed again",
              "payroll_nz_statutory_deductions": "0 backfilled, 8 changed, 0 changed again",
              "payroll_nz_superannuations": "0 backfilled, 1 changed, 0 changed again",
              "payroll_nz_timesheets": "0 backfilled, 0 changed, 0 changed again",
            },
          }
        `);
    }),
  );
});
