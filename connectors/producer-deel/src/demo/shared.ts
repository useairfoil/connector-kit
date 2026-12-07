import { Demo } from "@useairfoil/connector-kit";

import {
  AtsApplicationSchema,
  AtsApplicationSourceSchema,
  AtsInterviewPlanStageSchema,
  AtsCandidateSchema,
  AtsDepartmentSchema,
  AtsEmploymentTypeSchema,
  AtsFeedbackSchema,
  AtsHiringMemberSchema,
  AtsInterviewSchema,
  AtsJobBoardSchema,
  AtsJobPostingSchema,
  AtsJobSchema,
  AtsLocationSchema,
  AtsOfferSchema,
  AtsOpeningSchema,
  AtsReasonSchema,
  AtsTagSchema,
  AtsTeamSchema,
  VmsRequisitionSchema,
} from "../schemas/ats";
import {
  ContractAdjustmentSchema,
  ContractAmendmentSchema,
  ContractCustomFieldValueSchema,
  ContractDetailsSchema,
  ContractMilestoneSchema,
  ContractTaskSchema,
  EorContractAmendmentSchema,
  EorContractDetailsSchema,
  EorContractOffboardingSchema,
  OffCyclePaymentSchema,
  PaymentCycleSchema,
  PeopleCustomFieldValueSchema,
} from "../schemas/contracts";
import {
  EquityAmortizationSchema,
  EquityAwardSchema,
  EquityExerciseSchema,
  EquityExpenseSchema,
  EquityGrantSchema,
  EquityOptionLedgerSchema,
  EquityParticipantSchema,
  EquityValuationSchema,
} from "../schemas/equity";
import {
  AdjustmentCategorySchema,
  DeelInvoiceSchema,
  InvoiceAdjustmentSchema,
  InvoiceSchema,
  PaymentBreakdownSchema,
  PaymentSchema,
  RefundBreakdownSchema,
  RefundStatementSchema,
} from "../schemas/finance";
import { ImmigrationCaseSchema, ImmigrationNoteSchema } from "../schemas/immigration";
import {
  ContractCustomFieldSchema,
  DepartmentSchema,
  GroupSchema,
  LegalEntitySchema,
  ManagerSchema,
  OrganizationSchema,
  OrganizationStructureSchema,
  OrganizationTaskSchema,
  PeopleCustomFieldSchema,
  RoleSchema,
  TeamSchema,
  WorkerRelationTypeSchema,
  WorkingLocationSchema,
} from "../schemas/organization";
import {
  ContractTemplateSchema,
  ContractTerminationReasonSchema,
  CountrySchema,
  CurrencySchema,
  ItAssetSchema,
  ItOrderSchema,
  ItPolicySchema,
  JobTitleSchema,
  PaymentPolicySchema,
  SenioritySchema,
} from "../schemas/other";
import {
  CostCenterSchema,
  GpPayslipSchema,
  GrossToNetSchema,
  PayrollCycleSchema,
  PayrollGroupSchema,
  PayrollReportSchema,
} from "../schemas/payroll";
import {
  ShiftRateSchema,
  ShiftSchema,
  TimeOffEntitlementSchema,
  TimeOffPolicyAssignmentSchema,
  TimeOffEventSchema,
  TimeOffPolicySchema,
  TimeOffSchema,
  TimesheetSchema,
} from "../schemas/time";
import {
  ContractSchema,
  OffboardingSchema,
  OnboardingSchema,
  PersonSchema,
} from "../schemas/workforce";

const readAt = <const Name extends string, S extends Demo.DemoTable["rowSchema"]>(
  name: Name,
  rowSchema: S,
) => ({ name, rowSchema, version: "readAt" as const });

export const setupTables = [
  Demo.table(readAt("organizations", OrganizationSchema)),
  Demo.table(readAt("legal_entities", LegalEntitySchema)),
  Demo.table(readAt("teams", TeamSchema)),
  Demo.table(readAt("departments", DepartmentSchema)),
  Demo.table(readAt("groups", GroupSchema)),
  Demo.table(readAt("managers", ManagerSchema)),
  Demo.table(readAt("organization_structures", OrganizationStructureSchema)),
  Demo.table(readAt("contract_custom_fields", ContractCustomFieldSchema)),
  Demo.table(readAt("people_custom_fields", PeopleCustomFieldSchema)),
  Demo.table(readAt("organization_tasks", OrganizationTaskSchema)),
  Demo.table(readAt("roles", RoleSchema)),
  Demo.table(readAt("working_locations", WorkingLocationSchema)),
  Demo.table(readAt("worker_relation_types", WorkerRelationTypeSchema)),
  Demo.table(readAt("time_off_policies", TimeOffPolicySchema)),
  Demo.table(readAt("time_tracking_shift_rates", ShiftRateSchema)),
  Demo.table(readAt("adjustment_categories", AdjustmentCategorySchema)),
  Demo.table(readAt("deel_invoices", DeelInvoiceSchema)),
  Demo.table({ name: "refund_statements", rowSchema: RefundStatementSchema, version: "readTime" }),
  Demo.table(readAt("refund_breakdowns", RefundBreakdownSchema)),
  Demo.table(readAt("legal_entity_cost_centers", CostCenterSchema)),
  Demo.table(readAt("payroll_cycles", PayrollCycleSchema)),
  Demo.table(readAt("payroll_reports", PayrollReportSchema)),
  Demo.table(readAt("payroll_groups", PayrollGroupSchema)),
  Demo.table({ name: "ats_jobs", rowSchema: AtsJobSchema, version: "updated_at" }),
  Demo.table(readAt("ats_job_postings", AtsJobPostingSchema)),
  Demo.table(readAt("ats_openings", AtsOpeningSchema)),
  Demo.table(readAt("ats_hiring_members", AtsHiringMemberSchema)),
  Demo.table(readAt("ats_tags", AtsTagSchema)),
  Demo.table(readAt("ats_job_boards", AtsJobBoardSchema)),
  Demo.table(readAt("ats_reasons", AtsReasonSchema)),
  Demo.table(readAt("ats_departments", AtsDepartmentSchema)),
  Demo.table(readAt("ats_locations", AtsLocationSchema)),
  Demo.table(readAt("ats_teams", AtsTeamSchema)),
  Demo.table(readAt("ats_employment_types", AtsEmploymentTypeSchema)),
  Demo.table(readAt("ats_application_sources", AtsApplicationSourceSchema)),
  Demo.table(readAt("ats_interview_plan_stages", AtsInterviewPlanStageSchema)),
  Demo.table(readAt("vms_requisitions", VmsRequisitionSchema)),
  Demo.table(readAt("countries", CountrySchema)),
  Demo.table(readAt("currencies", CurrencySchema)),
  Demo.table(readAt("job_titles", JobTitleSchema)),
  Demo.table(readAt("seniorities", SenioritySchema)),
  Demo.table(readAt("it_policies", ItPolicySchema)),
  Demo.table(readAt("contract_templates", ContractTemplateSchema)),
  Demo.table(readAt("payment_policies", PaymentPolicySchema)),
  Demo.table(readAt("contract_termination_reasons", ContractTerminationReasonSchema)),
] as const;

export const groupTables = [
  Demo.table(readAt("contracts", ContractSchema)),
  Demo.table(readAt("contract_details", ContractDetailsSchema)),
  Demo.table(readAt("people", PersonSchema)),
  Demo.table(readAt("onboarding_tracker", OnboardingSchema)),
  Demo.table(readAt("offboarding_tracker", OffboardingSchema)),
  Demo.table(readAt("contract_custom_field_values", ContractCustomFieldValueSchema)),
  Demo.table(readAt("people_custom_field_values", PeopleCustomFieldValueSchema)),
  Demo.table({ name: "time_offs", rowSchema: TimeOffSchema, version: "updated_at" }),
  Demo.table(readAt("time_off_entitlements", TimeOffEntitlementSchema)),
  Demo.table(readAt("time_off_policy_assignments", TimeOffPolicyAssignmentSchema)),
  Demo.table(readAt("time_off_events", TimeOffEventSchema)),
  Demo.table({ name: "timesheets", rowSchema: TimesheetSchema, version: "readTime" }),
  Demo.table({ name: "time_tracking_shifts", rowSchema: ShiftSchema, version: "readTime" }),
  Demo.table({ name: "invoices", rowSchema: InvoiceSchema, version: "readTime" }),
  Demo.table({
    name: "invoice_adjustments",
    rowSchema: InvoiceAdjustmentSchema,
    version: "readTime",
  }),
  Demo.table({ name: "payments", rowSchema: PaymentSchema, version: "readTime" }),
  Demo.table(readAt("payment_breakdowns", PaymentBreakdownSchema)),
  Demo.table(readAt("contract_payment_cycles", PaymentCycleSchema)),
  Demo.table(readAt("contract_amendments", ContractAmendmentSchema)),
  Demo.table(readAt("eor_contract_amendments", EorContractAmendmentSchema)),
  Demo.table(readAt("eor_contract_details", EorContractDetailsSchema)),
  Demo.table(readAt("eor_contract_offboarding", EorContractOffboardingSchema)),
  Demo.table(readAt("contract_adjustments", ContractAdjustmentSchema)),
  Demo.table(readAt("contract_milestones", ContractMilestoneSchema)),
  Demo.table(readAt("contract_off_cycle_payments", OffCyclePaymentSchema)),
  Demo.table(readAt("contract_tasks", ContractTaskSchema)),
  Demo.table(readAt("gp_payslips", GpPayslipSchema)),
  Demo.table(readAt("payroll_gross_to_net", GrossToNetSchema)),
  Demo.table({ name: "ats_candidates", rowSchema: AtsCandidateSchema, version: "updated_at" }),
  Demo.table({ name: "ats_applications", rowSchema: AtsApplicationSchema, version: "updated_at" }),
  Demo.table({ name: "ats_interviews", rowSchema: AtsInterviewSchema, version: "updated_at" }),
  Demo.table({ name: "ats_feedback", rowSchema: AtsFeedbackSchema, version: "updated_at" }),
  Demo.table(readAt("ats_offers", AtsOfferSchema)),
  Demo.table(readAt("immigration_cases", ImmigrationCaseSchema)),
  Demo.table(readAt("immigration_notes", ImmigrationNoteSchema)),
  Demo.table(readAt("equity_grants", EquityGrantSchema)),
  Demo.table(readAt("equity_awards", EquityAwardSchema)),
  Demo.table(readAt("equity_participants", EquityParticipantSchema)),
  Demo.table(readAt("equity_option_ledger", EquityOptionLedgerSchema)),
  Demo.table(readAt("equity_valuations", EquityValuationSchema)),
  Demo.table(readAt("equity_expenses", EquityExpenseSchema)),
  Demo.table(readAt("equity_amortizations", EquityAmortizationSchema)),
  Demo.table(readAt("equity_exercises", EquityExerciseSchema)),
  Demo.table(readAt("it_assets", ItAssetSchema)),
  Demo.table(readAt("it_orders", ItOrderSchema)),
] as const;

export type SetupRows = Demo.DemoRows<typeof setupTables>;
export type Rows = Demo.DemoRows<typeof groupTables>;

const dayMs = 24 * 60 * 60 * 1000;

export const clock = ({ now }: Demo.DemoContext) => ({
  daysAgo: (days: number) => new Date(now.getTime() - days * dayMs),
  /** The first day of the month, some months back. */
  monthStart: (monthsAgo: number) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1)),
});

/** `YYYY-MM-DD`. */
export const day = (date: Date) => date.toISOString().slice(0, 10);

export const domain = "northwind.example";

// [id, name, country, currency]. The US entity has no Global Payroll.
export const legalEntities = [
  ["8c1f8a52-6f0e-4a8e-9b0e-1d2c3a4b5c01", "Northwind Labs Inc.", "US", "USD"],
  ["8c1f8a52-6f0e-4a8e-9b0e-1d2c3a4b5c02", "Northwind Labs Ltd", "GB", "GBP"],
  ["8c1f8a52-6f0e-4a8e-9b0e-1d2c3a4b5c03", "Northwind Labs GmbH", "DE", "EUR"],
] as const;
export const gpEntities = [1, 2] as const;

// [id, name]
export const teams = [
  ["5a8d7e10-1b2c-4d3e-8f4a-5b6c7d8e9f01", "Product"],
  ["5a8d7e10-1b2c-4d3e-8f4a-5b6c7d8e9f02", "Go-to-market"],
  ["5a8d7e10-1b2c-4d3e-8f4a-5b6c7d8e9f03", "Operations"],
] as const;

// [id, name, team]
export const departments = [
  ["d3e4f5a6-0001-4b7c-8d9e-0f1a2b3c4d01", "Engineering", 0],
  ["d3e4f5a6-0001-4b7c-8d9e-0f1a2b3c4d02", "Design", 0],
  ["d3e4f5a6-0001-4b7c-8d9e-0f1a2b3c4d03", "Sales", 1],
  ["d3e4f5a6-0001-4b7c-8d9e-0f1a2b3c4d04", "Marketing", 1],
  ["d3e4f5a6-0001-4b7c-8d9e-0f1a2b3c4d05", "Finance", 2],
  ["d3e4f5a6-0001-4b7c-8d9e-0f1a2b3c4d06", "People", 2],
] as const;

// [id, first name, last name], the client users who approve work.
export const managers = [
  ["c0a1b2c3-0002-4d5e-9f00-112233445501", "Maya", "Lindqvist"],
  ["c0a1b2c3-0002-4d5e-9f00-112233445502", "Daniel", "Okafor"],
  ["c0a1b2c3-0002-4d5e-9f00-112233445503", "Priya", "Raman"],
] as const;
export const managerEmail = (manager: number) => `${managers[manager][1].toLowerCase()}@${domain}`;

// [id, title, department, seniority]
export const jobTitles = [
  [1201n, "Software Engineer", 0],
  [1202n, "Senior Software Engineer", 0],
  [1203n, "Product Designer", 1],
  [1204n, "Account Executive", 2],
  [1205n, "Content Marketer", 3],
  [1206n, "Financial Analyst", 4],
  [1207n, "People Partner", 5],
] as const;

// [id, name, level]
export const seniorities = [
  [11n, "Junior (Individual Contributor Level 1)", 1],
  [12n, "Mid (Individual Contributor Level 2)", 2],
  [13n, "Senior (Individual Contributor Level 3)", 3],
  [14n, "Lead (Individual Contributor Level 4)", 4],
] as const;

// [code, name, currency, EOR support]
export const countries = [
  ["US", "United States", "USD", true],
  ["GB", "United Kingdom", "GBP", true],
  ["DE", "Germany", "EUR", true],
  ["PT", "Portugal", "EUR", true],
  ["PL", "Poland", "PLN", true],
  ["BR", "Brazil", "BRL", true],
  ["IN", "India", "INR", true],
] as const;

export const currencies = [
  ["USD", "US Dollar"],
  ["GBP", "British Pound"],
  ["EUR", "Euro"],
  ["PLN", "Polish Zloty"],
  ["BRL", "Brazilian Real"],
  ["INR", "Indian Rupee"],
] as const;

// [id, name]
export const timeOffPolicies = [
  ["7d0e1f2a-0003-4b4c-8d6e-7f8091a2b301", "Annual leave"],
  ["7d0e1f2a-0003-4b4c-8d6e-7f8091a2b302", "Sick leave"],
  ["7d0e1f2a-0003-4b4c-8d6e-7f8091a2b303", "Parental leave"],
] as const;
export const timeOffTypes = [
  "7d0e1f2a-0004-4b4c-8d6e-7f8091a2b301",
  "7d0e1f2a-0004-4b4c-8d6e-7f8091a2b302",
  "7d0e1f2a-0004-4b4c-8d6e-7f8091a2b303",
] as const;

// [id, name, label]
export const adjustmentCategories = [
  ["a1d2e3f4-0005-4a1b-8c2d-3e4f5a6b7c01", "bonus", "Bonus"],
  ["a1d2e3f4-0005-4a1b-8c2d-3e4f5a6b7c02", "expense", "Expense"],
  ["a1d2e3f4-0005-4a1b-8c2d-3e4f5a6b7c03", "deduction", "Deduction"],
] as const;

export const contractCustomField = "f1e2d3c4-0006-4a5b-9c8d-7e6f5a4b3c01";
export const peopleCustomField = "f1e2d3c4-0006-4a5b-9c8d-7e6f5a4b3c02";

/** Monthly payroll cycles, one year back, for entities with Global Payroll. */
export const payrollCycleId = (entity: number, monthsAgo: number) =>
  `pc-${entity}-${String(monthsAgo).padStart(2, "0")}`;
export const payrollMonths = 12;

// [id, title, department]
export const atsJobs = [
  ["b7c8d9e0-0007-4f1a-8b2c-3d4e5f6a7b01", "Senior Software Engineer", 0],
  ["b7c8d9e0-0007-4f1a-8b2c-3d4e5f6a7b02", "Product Designer", 1],
  ["b7c8d9e0-0007-4f1a-8b2c-3d4e5f6a7b03", "Account Executive", 2],
  ["b7c8d9e0-0007-4f1a-8b2c-3d4e5f6a7b04", "Financial Analyst", 4],
] as const;
export const atsJobPosting = (job: number) => `b7c8d9e0-0008-4f1a-8b2c-3d4e5f6a7b0${job + 1}`;

// [external ID, name, type, value]
export const shiftRates = [
  ["regular", "Regular hours", "MULTIPLIER_PERCENTAGE", 100],
  ["overtime", "Overtime", "MULTIPLIER_PERCENTAGE", 150],
  ["night", "Night shift", "PER_HOUR_FLAT_RATE", 4.5],
] as const;

// [id, name]
export const atsEmploymentTypes = [
  ["e7a1b2c3-0013-4d5e-8f6a-7b8c9d0e1f01", "Full-time"],
  ["e7a1b2c3-0013-4d5e-8f6a-7b8c9d0e1f02", "Contractor"],
] as const;
export const atsLocation = "e7a1b2c3-0014-4d5e-8f6a-7b8c9d0e1f01";
export const feedbackForm = "e7a1b2c3-0015-4d5e-8f6a-7b8c9d0e1f01";
