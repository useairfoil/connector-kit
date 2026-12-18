import { Demo } from "@useairfoil/connector-kit";

import {
  ActivityLogSchema,
  AppUserSchema,
  DeviceOrderSchema,
  DeviceSchema,
  SoftwareDeploymentSchema,
} from "../schemas/it";
import {
  CustomObjectFieldSchema,
  CustomObjectRecordSchema,
  CustomObjectSchema,
  ObjectCategorySchema,
} from "../schemas/objects";
import {
  BusinessPartnerGroupSchema,
  BusinessPartnerSchema,
  BusinessStructurePathSchema,
  CompanyLegalEntitySchema,
  CompanyLegalEntityWorkerSchema,
  CompanySchema,
  CustomFieldSchema,
  DepartmentSchema,
  EmploymentTypeSchema,
  JobCodeSchema,
  JobDimensionSchema,
  JobFunctionSchema,
  JobPayRateExceptionSchema,
  LegalEntitySchema,
  LevelSchema,
  LocationFactorSchema,
  SupergroupMemberSchema,
  SupergroupSchema,
  TeamSchema,
  TitleSchema,
  TrackSchema,
  WorkLocationSchema,
} from "../schemas/organization";
import {
  CandidateApplicationSchema,
  CandidateSchema,
  HeadcountPositionSchema,
  HeadcountPrioritySchema,
  JobRequisitionSchema,
} from "../schemas/recruiting";
import {
  BillSchema,
  CardTransactionSchema,
  FinanceCategorySchema,
  FinanceVendorSchema,
  ReimbursementSchema,
} from "../schemas/spend";
import {
  BreakPolicySchema,
  BreakTypeSchema,
  KioskBadgeSchema,
  LeaveAccrualSchema,
  LeaveBalanceSchema,
  LeaveRequestSchema,
  LeaveTypeSchema,
  ScheduleSchema,
  ShiftAssignmentSchema,
  ShiftInputSchema,
  TimeCardSchema,
  TimeEntrySchema,
  UnassignedShiftSchema,
} from "../schemas/time";
import {
  CompensationBandsDetailSchema,
  CompensationSchema,
  JobAssignmentChangeLogSchema,
  JobAssignmentSchema,
  JobCodeChangeLogSchema,
  JobPayRateExceptionChangeLogSchema,
  ScheduledJobAssignmentSchema,
  UserSchema,
  WorkerSchema,
  WorkerTimeSplitSchema,
} from "../schemas/workforce";

const readAt = <const Name extends string, S extends Demo.DemoTable["rowSchema"]>(
  name: Name,
  rowSchema: S,
) => ({ name, rowSchema, version: "readAt" as const });

const updatedAt = <const Name extends string, S extends Demo.DemoTable["rowSchema"]>(
  name: Name,
  rowSchema: S,
) => ({ name, rowSchema, version: "updated_at" as const });

export const setupTables = [
  Demo.table(readAt("companies", CompanySchema)),
  Demo.table(readAt("legal_entities", LegalEntitySchema)),
  Demo.table(readAt("company_legal_entities", CompanyLegalEntitySchema)),
  Demo.table(readAt("departments", DepartmentSchema)),
  Demo.table(readAt("teams", TeamSchema)),
  Demo.table(readAt("titles", TitleSchema)),
  Demo.table(readAt("levels", LevelSchema)),
  Demo.table(readAt("tracks", TrackSchema)),
  Demo.table(readAt("job_functions", JobFunctionSchema)),
  Demo.table(readAt("employment_types", EmploymentTypeSchema)),
  Demo.table(readAt("work_locations", WorkLocationSchema)),
  Demo.table(readAt("custom_fields", CustomFieldSchema)),
  Demo.table(readAt("business_partner_groups", BusinessPartnerGroupSchema)),
  Demo.table(readAt("business_structure_paths", BusinessStructurePathSchema)),
  Demo.table(readAt("job_dimensions", JobDimensionSchema)),
  Demo.table(readAt("job_codes", JobCodeSchema)),
  Demo.table(readAt("job_pay_rate_exceptions", JobPayRateExceptionSchema)),
  Demo.table(readAt("job_code_change_logs", JobCodeChangeLogSchema)),
  Demo.table(readAt("job_pay_rate_exception_change_logs", JobPayRateExceptionChangeLogSchema)),
  Demo.table(readAt("location_factors", LocationFactorSchema)),
  Demo.table(readAt("supergroups", SupergroupSchema)),
  Demo.table(readAt("headcount_priorities", HeadcountPrioritySchema)),
  Demo.table(updatedAt("job_requisitions", JobRequisitionSchema)),
  Demo.table(readAt("leave_types", LeaveTypeSchema)),
  Demo.table(readAt("break_policies", BreakPolicySchema)),
  Demo.table(readAt("break_types", BreakTypeSchema)),
  Demo.table(readAt("schedules", ScheduleSchema)),
  Demo.table(readAt("shift_inputs", ShiftInputSchema)),
  Demo.table(updatedAt("unassigned_shifts", UnassignedShiftSchema)),
  Demo.table(readAt("software_deployments", SoftwareDeploymentSchema)),
  Demo.table(readAt("finance_categories", FinanceCategorySchema)),
  Demo.table(readAt("finance_vendors", FinanceVendorSchema)),
  Demo.table(readAt("custom_objects", CustomObjectSchema)),
  Demo.table(readAt("object_categories", ObjectCategorySchema)),
  Demo.table(readAt("custom_object_fields", CustomObjectFieldSchema)),
  Demo.table(readAt("custom_object_records", CustomObjectRecordSchema)),
] as const;

export const groupTables = [
  Demo.table(updatedAt("workers", WorkerSchema)),
  Demo.table(updatedAt("users", UserSchema)),
  Demo.table(updatedAt("compensations", CompensationSchema)),
  Demo.table(updatedAt("compensation_bands_details", CompensationBandsDetailSchema)),
  Demo.table(readAt("company_legal_entity_workers", CompanyLegalEntityWorkerSchema)),
  Demo.table(readAt("supergroup_members", SupergroupMemberSchema)),
  Demo.table(readAt("business_partners", BusinessPartnerSchema)),
  Demo.table(readAt("job_assignments", JobAssignmentSchema)),
  Demo.table(readAt("job_assignment_change_logs", JobAssignmentChangeLogSchema)),
  Demo.table(readAt("scheduled_job_assignments", ScheduledJobAssignmentSchema)),
  Demo.table(readAt("worker_time_splits", WorkerTimeSplitSchema)),
  Demo.table(readAt("headcount_positions", HeadcountPositionSchema)),
  Demo.table(updatedAt("candidates", CandidateSchema)),
  Demo.table(updatedAt("candidate_applications", CandidateApplicationSchema)),
  Demo.table(updatedAt("leave_requests", LeaveRequestSchema)),
  Demo.table(updatedAt("leave_balances", LeaveBalanceSchema)),
  Demo.table(updatedAt("leave_accruals", LeaveAccrualSchema)),
  Demo.table(readAt("kiosk_badges", KioskBadgeSchema)),
  Demo.table(updatedAt("time_cards", TimeCardSchema)),
  Demo.table(updatedAt("time_entries", TimeEntrySchema)),
  Demo.table(updatedAt("shift_assignments", ShiftAssignmentSchema)),
  Demo.table(updatedAt("devices", DeviceSchema)),
  Demo.table(updatedAt("device_orders", DeviceOrderSchema)),
  Demo.table(updatedAt("app_users", AppUserSchema)),
  Demo.table(updatedAt("activity_log", ActivityLogSchema)),
  Demo.table(updatedAt("bills", BillSchema)),
  Demo.table(updatedAt("card_transactions", CardTransactionSchema)),
  Demo.table(updatedAt("reimbursements", ReimbursementSchema)),
] as const;

export type SetupRows = Demo.DemoRows<typeof setupTables>;
export type Rows = Demo.DemoRows<typeof groupTables>;

export const hourMs = 60 * 60 * 1000;
export const dayMs = 24 * hourMs;

export const clock = ({ now }: Demo.DemoContext) => ({
  daysAgo: (days: number) => new Date(now.getTime() - days * dayMs),
  /** The first day of the month, some months back. */
  monthStart: (monthsAgo: number) =>
    new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - monthsAgo, 1)),
});

/** `YYYY-MM-DD`. */
export const day = (date: Date) => date.toISOString().slice(0, 10);

/** Rippling time text, such as `2026-03-17T21:37:32.953000+00:00`. */
export const time = (date: Date) => date.toISOString().replace("Z", "000+00:00");

/** A Rippling ID: 24 hex digits, here made from a kind and a number. */
export const objectId = (kind: number, n: number) =>
  `6569${kind.toString(16).padStart(4, "0")}${n.toString(16).padStart(16, "0")}`;

// Kinds of IDs, so IDs of different tables never match.
export const kind = {
  company: 1,
  legalEntity: 2,
  department: 3,
  team: 4,
  title: 5,
  level: 6,
  track: 7,
  jobFunction: 8,
  employmentType: 9,
  workLocation: 10,
  customField: 11,
  partnerGroup: 12,
  structurePath: 13,
  jobDimension: 14,
  jobCode: 15,
  payRateException: 16,
  changeLog: 17,
  locationFactor: 18,
  supergroup: 19,
  priority: 20,
  requisition: 21,
  leaveType: 22,
  breakPolicy: 23,
  breakType: 24,
  schedule: 25,
  shiftInput: 26,
  shift: 27,
  deployment: 28,
  category: 29,
  vendor: 30,
  customObject: 31,
  objectCategory: 32,
  objectField: 33,
  worker: 40,
  user: 41,
  compensation: 42,
  row: 43,
} as const;

export const domain = "lakeside.example";
export const company = { id: objectId(kind.company, 1), name: "Lakeside Robotics" };

// [name, country, currency]
export const legalEntities = [
  ["Lakeside Robotics Inc.", "US", "USD"],
  ["Lakeside Robotics Ltd", "GB", "GBP"],
] as const;

// [name, parent]
export const departments = [
  ["Engineering", null],
  ["Platform", 0],
  ["Sales", null],
  ["Operations", null],
  ["People", null],
] as const;

export const teams = ["Robotics", "Cloud", "Field Sales", "Warehouse"] as const;

// [title, department, hourly]
export const titles = [
  ["Software Engineer", 0, false],
  ["Site Reliability Engineer", 1, false],
  ["Account Executive", 2, false],
  ["Warehouse Associate", 3, true],
  ["People Partner", 4, false],
] as const;

export const tracks = ["Individual Contributor", "Manager"] as const;
export const levels = ["L1", "L2", "L3", "L4"] as const;
export const jobFunctions = ["Engineering", "Sales", "Operations", "People"] as const;

// [label, type, time period]
export const employmentTypes = [
  ["Salaried, full-time", "EMPLOYEE", "SALARIED"],
  ["Hourly, full-time", "EMPLOYEE", "HOURLY"],
  ["Contractor", "CONTRACTOR", "HOURLY"],
] as const;

// [name, city, region, postal code, country]
export const workLocations = [
  ["Austin HQ", "Austin", "TX", "78701", "US"],
  ["Reno Warehouse", "Reno", "NV", "89502", "US"],
  ["London Office", "London", null, "EC2A 4NE", "GB"],
] as const;

/** Job codes of the "Cost center" dimension. */
export const costCenters = ["CC-100 R&D", "CC-200 Sales", "CC-300 Fulfillment"] as const;

// [name, paid]
export const leaveTypes = [
  ["Vacation", true],
  ["Sick", true],
  ["Unpaid leave", false],
] as const;

export const financeCategories = ["Travel", "Meals", "Software", "Office supplies"] as const;
export const financeVendors = ["Delta Air Lines", "Uber", "GitHub", "Staples"] as const;

export const apps = ["slack", "github", "google"] as const;

export const licenseObject = "licenses_1__c";
export const licenseCount = 3;
