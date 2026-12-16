import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { XeroClientService } from "../client/client";

import {
  NzDeductionFields,
  NzDeductionSchema,
  NzEarningsRateFields,
  NzEarningsRateSchema,
  NzEmployeeFields,
  NzEmployeeLeaveBalanceFields,
  NzEmployeeLeaveBalanceSchema,
  NzEmployeeLeaveFields,
  NzEmployeeLeaveSchema,
  NzEmployeeLeaveTypeFields,
  NzEmployeeLeaveTypeSchema,
  NzEmployeeOpeningBalanceFields,
  NzEmployeeOpeningBalanceSchema,
  NzEmployeePayTemplateFields,
  NzEmployeePayTemplateSchema,
  NzEmployeeSchema,
  NzEmployeeTaxFields,
  NzEmployeeTaxSchema,
  NzEmployeeWorkingPatternFields,
  NzEmployeeWorkingPatternSchema,
  NzLeaveTypeFields,
  NzLeaveTypeSchema,
  NzPayRunCalendarFields,
  NzPayRunCalendarSchema,
  NzPayRunFields,
  NzPayRunSchema,
  NzPayslipFields,
  NzPayslipSchema,
  NzReimbursementFields,
  NzReimbursementSchema,
  NzSalaryAndWageFields,
  NzSalaryAndWageSchema,
  NzSettingsFields,
  NzSettingsSchema,
  NzStatutoryDeductionFields,
  NzStatutoryDeductionSchema,
  NzSuperannuationFields,
  NzSuperannuationSchema,
  NzTimesheetFields,
  NzTimesheetSchema,
} from "../schemas/payroll-nz";
import { one, pages, perEmployee } from "./payroll";
import { snapshot, weekly } from "./shared";

export const makeNzEmployees = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_employees",
    rowSchema: NzEmployeeSchema,
    version: "readAt",
    ...(yield* snapshot(pages(client, "employees", Schema.Struct(NzEmployeeFields), "Employees"))),
  });
});

export const makeNzEarningsRates = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_earnings_rates",
    rowSchema: NzEarningsRateSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "earningsRates", Schema.Struct(NzEarningsRateFields), "EarningsRates"),
    )),
  });
});

export const makeNzDeductions = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_deductions",
    rowSchema: NzDeductionSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "deductions", Schema.Struct(NzDeductionFields), "Deductions"),
    )),
  });
});

export const makeNzLeaveTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_leave_types",
    rowSchema: NzLeaveTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "leaveTypes", Schema.Struct(NzLeaveTypeFields), "LeaveTypes"),
    )),
  });
});

export const makeNzReimbursements = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_reimbursements",
    rowSchema: NzReimbursementSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "reimbursements", Schema.Struct(NzReimbursementFields), "Reimbursements"),
    )),
  });
});

export const makeNzPayRunCalendars = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_pay_run_calendars",
    rowSchema: NzPayRunCalendarSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "payRunCalendars", Schema.Struct(NzPayRunCalendarFields), "PayRunCalendars"),
    )),
  });
});

export const makeNzPayRuns = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_pay_runs",
    rowSchema: NzPayRunSchema,
    version: "readAt",
    ...(yield* snapshot(pages(client, "payRuns", Schema.Struct(NzPayRunFields), "PayRuns"))),
  });
});

export const makeNzTimesheets = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_timesheets",
    rowSchema: NzTimesheetSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "timesheets", Schema.Struct(NzTimesheetFields), "Timesheets"),
    )),
  });
});

export const makeNzStatutoryDeductions = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_statutory_deductions",
    rowSchema: NzStatutoryDeductionSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(
        client,
        "statutoryDeductions",
        Schema.Struct(NzStatutoryDeductionFields),
        "StatutoryDeductions",
      ),
    )),
  });
});

export const makeNzSuperannuations = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_superannuations",
    rowSchema: NzSuperannuationSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "benefits", Schema.Struct(NzSuperannuationFields), "Superannuations"),
    )),
  });
});

export const makeNzPayslips = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_payslips",
    rowSchema: NzPayslipSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "payRuns", Schema.Struct({ payRunID: Schema.String }), "PayRuns").pipe(
        Effect.flatMap((runs) =>
          Effect.forEach(runs, ({ payRunID }) =>
            pages(client, "paySlips", Schema.Struct(NzPayslipFields), "PaySlips", {
              PayRunID: payRunID,
            }),
          ),
        ),
        Effect.map((lists) => lists.flat()),
      ),
    )),
  });
});

export const makeNzSettings = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_settings",
    rowSchema: NzSettingsSchema,
    version: "readAt",
    ...(yield* snapshot(
      Effect.all([
        one(client, "settings", Schema.Struct({ accounts: NzSettingsFields.accounts }), "Settings"),
        one(
          client,
          "trackingCategories",
          Schema.Struct({
            employeeGroupsTrackingCategoryID: NzSettingsFields.employeeGroupsTrackingCategoryID,
            timesheetTrackingCategoryID: NzSettingsFields.timesheetTrackingCategoryID,
          }),
          "Settings/TrackingCategories",
        ),
      ]).pipe(Effect.map(([settings, tracking]) => [{ id: "settings", ...settings, ...tracking }])),
    )),
  });
});

export const makeNzEmployeeTax = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_employee_tax",
    rowSchema: NzEmployeeTaxSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        one(
          client,
          "employeeTax",
          Schema.Struct(NzEmployeeTaxFields),
          `Employees/${employeeID}/Tax`,
        ).pipe(Effect.map((tax) => [{ ...tax, employeeID }])),
      ),
      weekly,
    )),
  });
});

export const makeNzEmployeeLeave = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_employee_leave",
    rowSchema: NzEmployeeLeaveSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "leave",
          Schema.Struct(NzEmployeeLeaveFields),
          `Employees/${employeeID}/Leave`,
        ).pipe(Effect.map((rows) => rows.map((row) => ({ ...row, employeeID })))),
      ),
      weekly,
    )),
  });
});

export const makeNzEmployeeLeaveBalances = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_employee_leave_balances",
    rowSchema: NzEmployeeLeaveBalanceSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "leaveBalances",
          Schema.Struct(NzEmployeeLeaveBalanceFields),
          `Employees/${employeeID}/LeaveBalances`,
        ).pipe(
          Effect.map((rows) =>
            rows.map((row) => ({
              ...row,
              id: `${employeeID}|${row.leaveTypeID}`,
              employeeID,
            })),
          ),
        ),
      ),
      weekly,
    )),
  });
});

export const makeNzEmployeeLeaveTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_employee_leave_types",
    rowSchema: NzEmployeeLeaveTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "leaveTypes",
          Schema.Struct(NzEmployeeLeaveTypeFields),
          `Employees/${employeeID}/LeaveTypes`,
        ).pipe(
          Effect.map((rows) =>
            rows.map((row) => ({
              ...row,
              id: `${employeeID}|${row.leaveTypeID}`,
              employeeID,
            })),
          ),
        ),
      ),
      weekly,
    )),
  });
});

export const makeNzEmployeePayTemplates = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_employee_pay_templates",
    rowSchema: NzEmployeePayTemplateSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        one(
          client,
          "payTemplate",
          Schema.Struct(NzEmployeePayTemplateFields),
          `Employees/${employeeID}/PayTemplates`,
        ).pipe(Effect.map((template) => [template])),
      ),
      weekly,
    )),
  });
});

export const makeNzSalaryAndWages = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_nz_salary_and_wages",
    rowSchema: NzSalaryAndWageSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "salaryAndWages",
          Schema.Struct(NzSalaryAndWageFields),
          `Employees/${employeeID}/SalaryAndWages`,
        ).pipe(Effect.map((rows) => rows.map((row) => ({ ...row, employeeID })))),
      ),
      weekly,
    )),
  });
});

export const makeNzEmployeeOpeningBalances = Effect.fnUntraced(function* (
  client: XeroClientService,
) {
  return Resource.entity({
    name: "payroll_nz_employee_opening_balances",
    rowSchema: NzEmployeeOpeningBalanceSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "openingBalances",
          Schema.Struct(NzEmployeeOpeningBalanceFields),
          `Employees/${employeeID}/OpeningBalances`,
        ).pipe(
          Effect.map((rows) =>
            rows.map((row) => ({
              ...row,
              id: `${employeeID}|${row.periodEndDate?.toISOString()}`,
              employeeID,
            })),
          ),
        ),
      ),
      weekly,
    )),
  });
});

export const makeNzEmployeeWorkingPatterns = Effect.fnUntraced(function* (
  client: XeroClientService,
) {
  return Resource.entity({
    name: "payroll_nz_employee_working_patterns",
    rowSchema: NzEmployeeWorkingPatternSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "payeeWorkingPatterns",
          Schema.Struct(NzEmployeeWorkingPatternFields),
          `Employees/${employeeID}/Working-Patterns`,
        ).pipe(Effect.map((rows) => rows.map((row) => ({ ...row, employeeID })))),
      ),
      weekly,
    )),
  });
});
