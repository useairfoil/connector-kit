import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import {
  AssetSchema,
  AssetSettingsSchema,
  AssetTypeSchema,
  FileAssociationSchema,
  FileSchema,
  FolderSchema,
  ProjectSchema,
  ProjectTaskSchema,
  ProjectTimeEntrySchema,
  ProjectUserSchema,
} from "../schemas/apps";
import { ContactSchema } from "../schemas/contacts";
import { InvoiceSchema } from "../schemas/invoices";
import {
  CreditNoteSchema,
  OverpaymentSchema,
  PaymentSchema,
  PrepaymentSchema,
} from "../schemas/payments";
import {
  AuDeductionTypeSchema,
  AuEarningsRateSchema,
  AuEmployeeSchema,
  AuLeaveApplicationSchema,
  AuLeaveTypeSchema,
  AuPayRunSchema,
  AuPayrollCalendarSchema,
  AuPayslipSchema,
  AuReimbursementTypeSchema,
  AuSettingsSchema,
  AuSuperFundSchema,
  AuTimesheetSchema,
} from "../schemas/payroll-au";
import {
  NzDeductionSchema,
  NzEarningsRateSchema,
  NzEmployeeLeaveBalanceSchema,
  NzEmployeeLeaveSchema,
  NzEmployeeLeaveTypeSchema,
  NzEmployeeOpeningBalanceSchema,
  NzEmployeePayTemplateSchema,
  NzEmployeeSchema,
  NzEmployeeTaxSchema,
  NzEmployeeWorkingPatternSchema,
  NzLeaveTypeSchema,
  NzPayRunCalendarSchema,
  NzPayRunSchema,
  NzPayslipSchema,
  NzReimbursementSchema,
  NzSalaryAndWageSchema,
  NzSettingsSchema,
  NzStatutoryDeductionSchema,
  NzSuperannuationSchema,
  NzTimesheetSchema,
} from "../schemas/payroll-nz";
import {
  UkBenefitSchema,
  UkDeductionSchema,
  UkEarningsOrderSchema,
  UkEarningsRateSchema,
  UkEmployeeLeaveBalanceSchema,
  UkEmployeeLeaveSchema,
  UkEmployeeLeaveTypeSchema,
  UkEmployeePayTemplateSchema,
  UkEmployeeSchema,
  UkEmployeeTaxSchema,
  UkLeaveTypeSchema,
  UkPayRunCalendarSchema,
  UkPayRunSchema,
  UkPayslipSchema,
  UkReimbursementSchema,
  UkSalaryAndWageSchema,
  UkSettingsSchema,
  UkStatutoryLeaveSchema,
  UkTimesheetSchema,
} from "../schemas/payroll-uk";
import { AttachmentSchema, HistorySchema } from "../schemas/records";
import {
  AgedReportCellSchema,
  ReportCellSchema,
  TaxReportCellSchema,
  TenNinetyNineSchema,
} from "../schemas/reports";
import {
  AccountSchema,
  BrandingThemeSchema,
  BudgetSchema,
  ContactGroupSchema,
  CurrencySchema,
  ItemSchema,
  OrganisationSchema,
  TaxRateSchema,
  TrackingCategorySchema,
  UserSchema,
} from "../schemas/settings";
import {
  BankTransactionSchema,
  BankTransferSchema,
  BatchPaymentSchema,
  LinkedTransactionSchema,
  ManualJournalSchema,
  PurchaseOrderSchema,
  QuoteSchema,
  RepeatingInvoiceSchema,
} from "../schemas/transactions";
import { appRows } from "./apps";
import { invoiceRows } from "./invoices";
import { payrollRows } from "./payroll";
import { reportRows } from "./reports";
import { setupRows } from "./setup";

export const demo = Demo.define({
  name: "producer-xero",
  setup: {
    tables: [
      Demo.table({
        name: "organisation",
        rowSchema: OrganisationSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "accounts",
        rowSchema: AccountSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "contacts",
        rowSchema: ContactSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "contact_groups",
        rowSchema: ContactGroupSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "credit_notes",
        rowSchema: CreditNoteSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "batch_payments",
        rowSchema: BatchPaymentSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "overpayments",
        rowSchema: OverpaymentSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "prepayments",
        rowSchema: PrepaymentSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "bank_transactions",
        rowSchema: BankTransactionSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "bank_transfers",
        rowSchema: BankTransferSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "manual_journals",
        rowSchema: ManualJournalSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "purchase_orders",
        rowSchema: PurchaseOrderSchema,
        version: "readAt",
      }),
      Demo.table({ name: "quotes", rowSchema: QuoteSchema, version: "readAt" }),
      Demo.table({
        name: "repeating_invoices",
        rowSchema: RepeatingInvoiceSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "linked_transactions",
        rowSchema: LinkedTransactionSchema,
        version: "readAt",
      }),
      Demo.table({ name: "items", rowSchema: ItemSchema, version: "readAt" }),
      Demo.table({
        name: "tax_rates",
        rowSchema: TaxRateSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "tracking_categories",
        rowSchema: TrackingCategorySchema,
        version: "readAt",
      }),
      Demo.table({
        name: "currencies",
        rowSchema: CurrencySchema,
        version: "readAt",
      }),
      Demo.table({
        name: "branding_themes",
        rowSchema: BrandingThemeSchema,
        version: "readAt",
      }),
      Demo.table({ name: "users", rowSchema: UserSchema, version: "readAt" }),
      Demo.table({
        name: "budgets",
        rowSchema: BudgetSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "report_cells",
        rowSchema: ReportCellSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "aged_report_cells",
        rowSchema: AgedReportCellSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "tax_reports",
        rowSchema: TaxReportCellSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "ten_ninety_nine",
        rowSchema: TenNinetyNineSchema,
        version: "readAt",
      }),
      Demo.table({ name: "assets", rowSchema: AssetSchema, version: "readAt" }),
      Demo.table({
        name: "asset_types",
        rowSchema: AssetTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "asset_settings",
        rowSchema: AssetSettingsSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "projects",
        rowSchema: ProjectSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "project_tasks",
        rowSchema: ProjectTaskSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "project_time_entries",
        rowSchema: ProjectTimeEntrySchema,
        version: "readAt",
      }),
      Demo.table({
        name: "project_users",
        rowSchema: ProjectUserSchema,
        version: "readAt",
      }),
      Demo.table({ name: "files", rowSchema: FileSchema, version: "readAt" }),
      Demo.table({
        name: "folders",
        rowSchema: FolderSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "file_associations",
        rowSchema: FileAssociationSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_employees",
        rowSchema: AuEmployeeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_leave_applications",
        rowSchema: AuLeaveApplicationSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_payroll_calendars",
        rowSchema: AuPayrollCalendarSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_pay_runs",
        rowSchema: AuPayRunSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_super_funds",
        rowSchema: AuSuperFundSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_timesheets",
        rowSchema: AuTimesheetSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_payslips",
        rowSchema: AuPayslipSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_earnings_rates",
        rowSchema: AuEarningsRateSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_deduction_types",
        rowSchema: AuDeductionTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_leave_types",
        rowSchema: AuLeaveTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_reimbursement_types",
        rowSchema: AuReimbursementTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_au_settings",
        rowSchema: AuSettingsSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_employees",
        rowSchema: UkEmployeeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_earnings_rates",
        rowSchema: UkEarningsRateSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_deductions",
        rowSchema: UkDeductionSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_leave_types",
        rowSchema: UkLeaveTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_reimbursements",
        rowSchema: UkReimbursementSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_pay_run_calendars",
        rowSchema: UkPayRunCalendarSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_pay_runs",
        rowSchema: UkPayRunSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_timesheets",
        rowSchema: UkTimesheetSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_benefits",
        rowSchema: UkBenefitSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_earnings_orders",
        rowSchema: UkEarningsOrderSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_payslips",
        rowSchema: UkPayslipSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_settings",
        rowSchema: UkSettingsSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_employee_tax",
        rowSchema: UkEmployeeTaxSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_employee_leave",
        rowSchema: UkEmployeeLeaveSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_employee_leave_balances",
        rowSchema: UkEmployeeLeaveBalanceSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_employee_leave_types",
        rowSchema: UkEmployeeLeaveTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_employee_pay_templates",
        rowSchema: UkEmployeePayTemplateSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_salary_and_wages",
        rowSchema: UkSalaryAndWageSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_uk_statutory_leaves",
        rowSchema: UkStatutoryLeaveSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employees",
        rowSchema: NzEmployeeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_earnings_rates",
        rowSchema: NzEarningsRateSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_deductions",
        rowSchema: NzDeductionSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_leave_types",
        rowSchema: NzLeaveTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_reimbursements",
        rowSchema: NzReimbursementSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_pay_run_calendars",
        rowSchema: NzPayRunCalendarSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_pay_runs",
        rowSchema: NzPayRunSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_timesheets",
        rowSchema: NzTimesheetSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_statutory_deductions",
        rowSchema: NzStatutoryDeductionSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_superannuations",
        rowSchema: NzSuperannuationSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_payslips",
        rowSchema: NzPayslipSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_settings",
        rowSchema: NzSettingsSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employee_tax",
        rowSchema: NzEmployeeTaxSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employee_leave",
        rowSchema: NzEmployeeLeaveSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employee_leave_balances",
        rowSchema: NzEmployeeLeaveBalanceSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employee_leave_types",
        rowSchema: NzEmployeeLeaveTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employee_pay_templates",
        rowSchema: NzEmployeePayTemplateSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_salary_and_wages",
        rowSchema: NzSalaryAndWageSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employee_opening_balances",
        rowSchema: NzEmployeeOpeningBalanceSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payroll_nz_employee_working_patterns",
        rowSchema: NzEmployeeWorkingPatternSchema,
        version: "readAt",
      }),
    ],
    rows: (context) => ({
      ...setupRows(context),
      ...reportRows(context),
      ...appRows(context),
      ...payrollRows(context),
    }),
  },
  group: {
    tables: [
      Demo.table({
        name: "invoices",
        rowSchema: InvoiceSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "payments",
        rowSchema: PaymentSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "history",
        rowSchema: HistorySchema,
        version: "readAt",
      }),
      Demo.table({
        name: "attachments",
        rowSchema: AttachmentSchema,
        version: "readAt",
      }),
    ],
    rows: invoiceRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
