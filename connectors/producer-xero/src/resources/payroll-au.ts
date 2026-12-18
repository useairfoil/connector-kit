import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import { allPages, list, type XeroClientService } from "../client/client";
import {
  AuDeductionTypeFields,
  AuDeductionTypeSchema,
  AuEarningsRateFields,
  AuEarningsRateSchema,
  AuEmployeeFields,
  AuEmployeeSchema,
  AuLeaveApplicationFields,
  AuLeaveApplicationSchema,
  AuLeaveTypeFields,
  AuLeaveTypeSchema,
  AuPayRunFields,
  AuPayRunSchema,
  AuPayrollCalendarFields,
  AuPayrollCalendarSchema,
  AuPayslipFields,
  AuPayslipSchema,
  AuReimbursementTypeFields,
  AuReimbursementTypeSchema,
  AuSettingsFields,
  AuSettingsSchema,
  AuSuperFundFields,
  AuSuperFundSchema,
  AuTimesheetFields,
  AuTimesheetSchema,
} from "../schemas/payroll-au";
import { modified, snapshot, withReadAt } from "./shared";

const basePath = "/payroll.xro/1.0";
// Payroll AU pages are always 100 rows.
const pageSize = 100;

const PayRunPayslips = Schema.Struct({
  Payslips: Schema.optional(Schema.Array(Schema.Struct({ PayslipID: Schema.String }))),
});

// One `PayItems` call holds earnings rates, deduction, leave and reimbursement types.
const payItems = <A>(client: XeroClientService, key: string, item: Schema.Decoder<A>) =>
  client
    .get(
      Schema.Struct({
        PayItems: Schema.Struct({ [key]: Schema.optional(Schema.Array(item)) }),
      }),
      `${basePath}/PayItems`,
    )
    .pipe(Effect.map(({ PayItems }) => PayItems[key] ?? []));

export const makeAuEmployees = (client: XeroClientService) => {
  const item = Schema.Struct(AuEmployeeFields);
  return Resource.entity({
    name: "payroll_au_employees",
    rowSchema: AuEmployeeSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "Employees", item, `${basePath}/Employees`, {
            params: { page },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
  });
};

export const makeAuLeaveApplications = (client: XeroClientService) => {
  const item = Schema.Struct(AuLeaveApplicationFields);
  return Resource.entity({
    name: "payroll_au_leave_applications",
    rowSchema: AuLeaveApplicationSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "LeaveApplications", item, `${basePath}/LeaveApplications`, {
            params: { page },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
  });
};

export const makeAuPayrollCalendars = (client: XeroClientService) => {
  const item = Schema.Struct(AuPayrollCalendarFields);
  return Resource.entity({
    name: "payroll_au_payroll_calendars",
    rowSchema: AuPayrollCalendarSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "PayrollCalendars", item, `${basePath}/PayrollCalendars`, {
            params: { page },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
  });
};

export const makeAuPayRuns = (client: XeroClientService) => {
  const item = Schema.Struct(AuPayRunFields);
  return Resource.entity({
    name: "payroll_au_pay_runs",
    rowSchema: AuPayRunSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "PayRuns", item, `${basePath}/PayRuns`, {
            params: { page },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
  });
};

export const makeAuSuperFunds = (client: XeroClientService) => {
  const item = Schema.Struct(AuSuperFundFields);
  return Resource.entity({
    name: "payroll_au_super_funds",
    rowSchema: AuSuperFundSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "SuperFunds", item, `${basePath}/Superfunds`, {
            params: { page },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
  });
};

export const makeAuTimesheets = (client: XeroClientService) => {
  const item = Schema.Struct(AuTimesheetFields);
  return Resource.entity({
    name: "payroll_au_timesheets",
    rowSchema: AuTimesheetSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "Timesheets", item, `${basePath}/Timesheets`, {
            params: { page },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
  });
};

export const makeAuPayslips = (client: XeroClientService) => {
  const item = Schema.Struct(AuPayslipFields);
  const payslip = (PayRunID: string, PayslipID: string) =>
    client
      .get(Schema.Struct({ Payslip: item }), `${basePath}/Payslip/${PayslipID}`)
      .pipe(Effect.map(({ Payslip }) => ({ ...Payslip, PayRunID })));
  return Resource.entity({
    name: "payroll_au_payslips",
    rowSchema: AuPayslipSchema,
    version: "readAt",
    ...modified(
      {
        // No `pageSize`: this pages the pay runs itself, since one pay run
        // has many payslips. A daily full read would cost a call per payslip
        // ever made, so payslips only follow pay runs with a newer update time.
        fullReadDaily: false,
        read: ({ modifiedSince }) =>
          allPages(pageSize, (page) =>
            list(
              client,
              "PayRuns",
              Schema.Struct({ PayRunID: Schema.String }),
              `${basePath}/PayRuns`,
              {
                params: { page },
                modifiedSince,
              },
            ),
          ).pipe(
            Effect.flatMap((runs) =>
              Effect.forEach(runs, ({ PayRunID }) =>
                list(client, "PayRuns", PayRunPayslips, `${basePath}/PayRuns/${PayRunID}`).pipe(
                  Effect.flatMap((detail) =>
                    Effect.forEach(
                      detail.flatMap((run) => run.Payslips ?? []),
                      ({ PayslipID }) => payslip(PayRunID, PayslipID),
                    ),
                  ),
                ),
              ),
            ),
            Effect.map((lists) => lists.flat()),
          ),
      },
      withReadAt,
    ),
  });
};

export const makeAuEarningsRates = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_au_earnings_rates",
    rowSchema: AuEarningsRateSchema,
    version: "readAt",
    ...(yield* snapshot(payItems(client, "EarningsRates", Schema.Struct(AuEarningsRateFields)))),
  });
});

export const makeAuDeductionTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_au_deduction_types",
    rowSchema: AuDeductionTypeSchema,
    version: "readAt",
    ...(yield* snapshot(payItems(client, "DeductionTypes", Schema.Struct(AuDeductionTypeFields)))),
  });
});

export const makeAuLeaveTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_au_leave_types",
    rowSchema: AuLeaveTypeSchema,
    version: "readAt",
    ...(yield* snapshot(payItems(client, "LeaveTypes", Schema.Struct(AuLeaveTypeFields)))),
  });
});

export const makeAuReimbursementTypes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_au_reimbursement_types",
    rowSchema: AuReimbursementTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      payItems(client, "ReimbursementTypes", Schema.Struct(AuReimbursementTypeFields)),
    )),
  });
});

export const makeAuSettings = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "payroll_au_settings",
    rowSchema: AuSettingsSchema,
    version: "readAt",
    ...(yield* snapshot(
      client
        .get(Schema.Struct({ Settings: Schema.Struct(AuSettingsFields) }), `${basePath}/Settings`)
        .pipe(Effect.map(({ Settings }) => [{ ...Settings, id: "settings" }])),
    )),
  });
});
