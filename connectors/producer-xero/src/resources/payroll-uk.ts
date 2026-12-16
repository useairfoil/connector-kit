import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { XeroClientService } from "../client/client";

import {
  UkBenefitFields,
  UkBenefitSchema,
  UkDeductionFields,
  UkDeductionSchema,
  UkEarningsOrderFields,
  UkEarningsOrderSchema,
  UkEarningsRateFields,
  UkEarningsRateSchema,
  UkEmployeeFields,
  UkEmployeeLeaveBalanceFields,
  UkEmployeeLeaveBalanceSchema,
  UkEmployeeLeaveFields,
  UkEmployeeLeaveSchema,
  UkEmployeeLeaveTypeFields,
  UkEmployeeLeaveTypeSchema,
  UkEmployeePayTemplateFields,
  UkEmployeePayTemplateSchema,
  UkEmployeeSchema,
  UkEmployeeTaxFields,
  UkEmployeeTaxSchema,
  UkLeaveTypeFields,
  UkLeaveTypeSchema,
  UkPayRunCalendarFields,
  UkPayRunCalendarSchema,
  UkPayRunFields,
  UkPayRunSchema,
  UkPayslipFields,
  UkPayslipSchema,
  UkReimbursementFields,
  UkReimbursementSchema,
  UkSalaryAndWageFields,
  UkSalaryAndWageSchema,
  UkSettingsFields,
  UkSettingsSchema,
  UkStatutoryLeaveFields,
  UkStatutoryLeaveSchema,
  UkTimesheetFields,
  UkTimesheetSchema,
} from "../schemas/payroll-uk";
import { one, pages, perEmployee } from "./payroll";
import { snapshot, weekly } from "./shared";

export const makeUkEmployees = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_employees",
    rowSchema: UkEmployeeSchema,
    version: "readAt",
    ...(yield* snapshot(pages(client, "employees", Schema.Struct(UkEmployeeFields), "Employees"))),
  });
});

export const makeUkEarningsRates = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_earnings_rates",
    rowSchema: UkEarningsRateSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "earningsRates", Schema.Struct(UkEarningsRateFields), "EarningsRates"),
    )),
  });
});

export const makeUkDeductions = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_deductions",
    rowSchema: UkDeductionSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "deductions", Schema.Struct(UkDeductionFields), "Deductions"),
    )),
  });
});

export const makeUkLeaveTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_leave_types",
    rowSchema: UkLeaveTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "leaveTypes", Schema.Struct(UkLeaveTypeFields), "LeaveTypes"),
    )),
  });
});

export const makeUkReimbursements = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_reimbursements",
    rowSchema: UkReimbursementSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "reimbursements", Schema.Struct(UkReimbursementFields), "Reimbursements"),
    )),
  });
});

export const makeUkPayRunCalendars = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_pay_run_calendars",
    rowSchema: UkPayRunCalendarSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "payRunCalendars", Schema.Struct(UkPayRunCalendarFields), "PayRunCalendars"),
    )),
  });
});

export const makeUkPayRuns = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_pay_runs",
    rowSchema: UkPayRunSchema,
    version: "readAt",
    ...(yield* snapshot(pages(client, "payRuns", Schema.Struct(UkPayRunFields), "PayRuns"))),
  });
});

export const makeUkTimesheets = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_timesheets",
    rowSchema: UkTimesheetSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "timesheets", Schema.Struct(UkTimesheetFields), "Timesheets"),
    )),
  });
});

export const makeUkBenefits = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_benefits",
    rowSchema: UkBenefitSchema,
    version: "readAt",
    ...(yield* snapshot(pages(client, "benefits", Schema.Struct(UkBenefitFields), "Benefits"))),
  });
});

export const makeUkEarningsOrders = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_earnings_orders",
    rowSchema: UkEarningsOrderSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "statutoryDeductions", Schema.Struct(UkEarningsOrderFields), "EarningsOrders"),
    )),
  });
});

export const makeUkPayslips = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_payslips",
    rowSchema: UkPayslipSchema,
    version: "readAt",
    ...(yield* snapshot(
      pages(client, "payRuns", Schema.Struct({ payRunID: Schema.String }), "PayRuns").pipe(
        Effect.flatMap((runs) =>
          Effect.forEach(runs, ({ payRunID }) =>
            pages(client, "paySlips", Schema.Struct(UkPayslipFields), "Payslips", {
              PayRunID: payRunID,
            }),
          ),
        ),
        Effect.map((lists) => lists.flat()),
      ),
    )),
  });
});

export const makeUkSettings = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_settings",
    rowSchema: UkSettingsSchema,
    version: "readAt",
    ...(yield* snapshot(
      Effect.all([
        one(client, "settings", Schema.Struct({ accounts: UkSettingsFields.accounts }), "Settings"),
        one(
          client,
          "trackingCategories",
          Schema.Struct({
            employeeGroupsTrackingCategoryID: UkSettingsFields.employeeGroupsTrackingCategoryID,
            timesheetTrackingCategoryID: UkSettingsFields.timesheetTrackingCategoryID,
          }),
          "Settings/trackingCategories",
        ),
      ]).pipe(Effect.map(([settings, tracking]) => [{ id: "settings", ...settings, ...tracking }])),
    )),
  });
});

export const makeUkEmployeeTax = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_employee_tax",
    rowSchema: UkEmployeeTaxSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        one(
          client,
          "employeeTax",
          Schema.Struct(UkEmployeeTaxFields),
          `Employees/${employeeID}/Tax`,
        ).pipe(Effect.map((tax) => [{ ...tax, employeeID }])),
      ),
      weekly,
    )),
  });
});

export const makeUkEmployeeLeave = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_employee_leave",
    rowSchema: UkEmployeeLeaveSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "leave",
          Schema.Struct(UkEmployeeLeaveFields),
          `Employees/${employeeID}/Leave`,
        ).pipe(Effect.map((rows) => rows.map((row) => ({ ...row, employeeID })))),
      ),
      weekly,
    )),
  });
});

export const makeUkEmployeeLeaveBalances = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_employee_leave_balances",
    rowSchema: UkEmployeeLeaveBalanceSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "leaveBalances",
          Schema.Struct(UkEmployeeLeaveBalanceFields),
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

export const makeUkEmployeeLeaveTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_employee_leave_types",
    rowSchema: UkEmployeeLeaveTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "leaveTypes",
          Schema.Struct(UkEmployeeLeaveTypeFields),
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

export const makeUkEmployeePayTemplates = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_employee_pay_templates",
    rowSchema: UkEmployeePayTemplateSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        one(
          client,
          "payTemplate",
          Schema.Struct(UkEmployeePayTemplateFields),
          `Employees/${employeeID}/PayTemplates`,
        ).pipe(Effect.map((template) => [template])),
      ),
      weekly,
    )),
  });
});

export const makeUkSalaryAndWages = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_salary_and_wages",
    rowSchema: UkSalaryAndWageSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "salaryAndWages",
          Schema.Struct(UkSalaryAndWageFields),
          `Employees/${employeeID}/SalaryAndWages`,
        ).pipe(Effect.map((rows) => rows.map((row) => ({ ...row, employeeID })))),
      ),
      weekly,
    )),
  });
});

export const makeUkStatutoryLeaves = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_uk_statutory_leaves",
    rowSchema: UkStatutoryLeaveSchema,
    version: "readAt",
    ...(yield* snapshot(
      perEmployee(client, ({ employeeID }) =>
        pages(
          client,
          "statutoryLeaves",
          Schema.Struct(UkStatutoryLeaveFields),
          `StatutoryLeaves/Summary/${employeeID}`,
        ),
      ),
      weekly,
    )),
  });
});
