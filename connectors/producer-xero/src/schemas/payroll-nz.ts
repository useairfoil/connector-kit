import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { IsoDate, field, Json, Optional, snapshotReadAt } from "./shared";

export const NzEmployeeFields = {
  employeeID: field(Schema.String, "Xero unique identifier for the employee."),
  title: field(Optional(Schema.String), "Title of the employee."),
  firstName: field(Optional(Schema.String), "First name of employee."),
  lastName: field(Optional(Schema.String), "Last name of employee."),
  dateOfBirth: field(Optional(IsoDate), "Date of birth of the employee (YYYY-MM-DD)."),
  address: field(
    Optional(
      Schema.Struct({
        addressLine1: field(Optional(Schema.String), "Address line 1 for employee home address."),
        addressLine2: field(Optional(Schema.String), "Address line 2 for employee home address."),
        city: field(Optional(Schema.String), "Suburb for employee home address."),
        suburb: field(Optional(Schema.String), "Suburb for employee home address."),
        postCode: field(Optional(Schema.String), "PostCode for employee home address."),
        countryName: field(Optional(Schema.String), "Country of HomeAddress."),
      }),
    ),
    "Address.",
  ),
  email: field(Optional(Schema.String), "The email address for the employee."),
  gender: field(Optional(Schema.String), "The employee’s gender."),
  phoneNumber: field(Optional(Schema.String), "Employee phone number."),
  startDate: field(
    Optional(IsoDate),
    "Employment start date of the employee at the time it was requested.",
  ),
  endDate: field(
    Optional(IsoDate),
    "Employment end date of the employee at the time it was requested.",
  ),
  payrollCalendarID: field(
    Optional(Schema.String),
    "Xero unique identifier for the payroll calendar of the employee.",
  ),
  updatedDateUTC: field(Optional(IsoDate), "UTC timestamp of last update to the employee."),
  createdDateUTC: field(Optional(IsoDate), "UTC timestamp when the employee was created in Xero."),
  jobTitle: field(Optional(Schema.String), "Employee's job title."),
  engagementType: field(Optional(Schema.String), "Engagement type of the employee."),
  fixedTermEndDate: field(
    Optional(IsoDate),
    "End date for an employee with a fixed-term engagement type.",
  ),
};

export const NzEmployeeSchema = Schema.Struct({ ...NzEmployeeFields, readAt: snapshotReadAt })
  .annotate({ description: "NZ payroll employees." })
  .pipe(Iceberg.identifier("employeeID"));

export const NzEarningsRateFields = {
  earningsRateID: field(Schema.String, "Xero unique identifier for an earning rate."),
  name: field(Optional(Schema.String), "Name of the earning rate."),
  earningsType: field(
    Optional(Schema.String),
    "Indicates how an employee will be paid when taking this type of earning.",
  ),
  rateType: field(Optional(Schema.String), "Indicates the type of the earning rate."),
  typeOfUnits: field(Optional(Schema.String), "The type of units used to record earnings."),
  currentRecord: field(Optional(Schema.Boolean), "Indicates whether an earning type is active."),
  expenseAccountID: field(
    Optional(Schema.String),
    "The account that will be used for the earnings rate.",
  ),
  ratePerUnit: field(Optional(Schema.Finite), "Default rate per unit (optional)."),
  multipleOfOrdinaryEarningsRate: field(
    Optional(Schema.Finite),
    "This is the multiplier used to calculate the rate per unit, based on the employee’s ordinary earnings rate.",
  ),
  fixedAmount: field(Optional(Schema.Finite), "Optional Fixed Rate Amount."),
};

export const NzEarningsRateSchema = Schema.Struct({
  ...NzEarningsRateFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ payroll earnings rates." })
  .pipe(Iceberg.identifier("earningsRateID"));

export const NzDeductionFields = {
  deductionId: field(Schema.String, "The Xero identifier for Deduction."),
  deductionName: field(Optional(Schema.String), "Name of the deduction."),
  deductionCategory: field(Optional(Schema.String), "Deduction Category type."),
  liabilityAccountId: field(Optional(Schema.String), "Xero identifier for Liability Account."),
  currentRecord: field(Optional(Schema.Boolean), "Identifier of a record is active or not."),
  standardAmount: field(Optional(Schema.Finite), "Standard amount of the deduction."),
};

export const NzDeductionSchema = Schema.Struct({ ...NzDeductionFields, readAt: snapshotReadAt })
  .annotate({ description: "NZ payroll deductions." })
  .pipe(Iceberg.identifier("deductionId"));

export const NzLeaveTypeFields = {
  leaveTypeID: field(Schema.String, "Xero unique identifier for the leave type."),
  name: field(Optional(Schema.String), "Name of the leave type."),
  isPaidLeave: field(
    Optional(Schema.Boolean),
    "Indicate that an employee will be paid when taking this type of leave.",
  ),
  showOnPayslip: field(
    Optional(Schema.Boolean),
    "Indicate that a balance for this leave type to be shown on the employee’s payslips.",
  ),
  updatedDateUTC: field(Optional(IsoDate), "UTC timestamp of last update to the leave type note."),
  isActive: field(Optional(Schema.Boolean), "Shows whether the leave type is active or not."),
  typeOfUnits: field(Optional(Schema.String), "The type of units to be paid for the leave type."),
  typeOfUnitsToAccrue: field(
    Optional(Schema.String),
    "The type of units to be accrued for the leave type.",
  ),
};

export const NzLeaveTypeSchema = Schema.Struct({ ...NzLeaveTypeFields, readAt: snapshotReadAt })
  .annotate({ description: "NZ payroll leave types." })
  .pipe(Iceberg.identifier("leaveTypeID"));

export const NzReimbursementFields = {
  reimbursementID: field(Schema.String, "Xero unique identifier for a reimbursement."),
  name: field(Optional(Schema.String), "Name of the reimbursement."),
  accountID: field(
    Optional(Schema.String),
    "Xero unique identifier for the account used for the reimbursement.",
  ),
  currentRecord: field(
    Optional(Schema.Boolean),
    "Indicates that whether the reimbursement is active.",
  ),
  reimbursementCategory: field(Optional(Schema.String), "See Reimbursement Categories."),
  calculationType: field(Optional(Schema.String), "See Calculation Types."),
  standardAmount: field(Optional(Schema.String), "Optional Fixed Rate Amount."),
  standardTypeOfUnits: field(Optional(Schema.String), "Optional Type Of Units."),
  standardRatePerUnit: field(Optional(Schema.Finite), "Optional Rate Per Unit."),
};

export const NzReimbursementSchema = Schema.Struct({
  ...NzReimbursementFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ payroll reimbursements." })
  .pipe(Iceberg.identifier("reimbursementID"));

export const NzPayRunCalendarFields = {
  payrollCalendarID: field(Schema.String, "Xero unique identifier for the payroll calendar."),
  name: field(Optional(Schema.String), "Name of the calendar."),
  calendarType: field(Optional(Schema.String), "Calendar Type."),
  periodStartDate: field(Optional(IsoDate), "Period start date of the calendar."),
  periodEndDate: field(Optional(IsoDate), "Period end date of the calendar."),
  paymentDate: field(Optional(IsoDate), "Payment date of the calendar."),
  updatedDateUTC: field(
    Optional(IsoDate),
    "UTC timestamp of the last update to the pay run calendar.",
  ),
};

export const NzPayRunCalendarSchema = Schema.Struct({
  ...NzPayRunCalendarFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ payroll pay run calendars." })
  .pipe(Iceberg.identifier("payrollCalendarID"));

export const NzPayRunFields = {
  payRunID: field(Schema.String, "Xero unique identifier for the pay run."),
  payrollCalendarID: field(
    Optional(Schema.String),
    "Xero unique identifier for the payroll calendar.",
  ),
  periodStartDate: field(Optional(IsoDate), "Period start date of the payroll calendar."),
  periodEndDate: field(Optional(IsoDate), "Period end date of the payroll calendar."),
  paymentDate: field(Optional(IsoDate), "Payment date of the pay run."),
  totalCost: field(Optional(Schema.Finite), "Total cost of the pay run."),
  totalPay: field(Optional(Schema.Finite), "Total pay of the pay run."),
  payRunStatus: field(Optional(Schema.String), "Pay run status."),
  payRunType: field(Optional(Schema.String), "Pay run type."),
  calendarType: field(Optional(Schema.String), "Calendar Type."),
  postedDateTime: field(Optional(IsoDate), "Posted date time of the pay run."),
};

export const NzPayRunSchema = Schema.Struct({ ...NzPayRunFields, readAt: snapshotReadAt })
  .annotate({ description: "NZ payroll pay runs. Payslips are in their own table." })
  .pipe(Iceberg.identifier("payRunID"));

export const NzPayslipFields = {
  paySlipID: field(Schema.String, "The Xero identifier for a PaySlip."),
  employeeID: field(Optional(Schema.String), "The Xero identifier for payroll employee."),
  payRunID: field(Optional(Schema.String), "The Xero identifier for the associated payrun."),
  lastEdited: field(Optional(IsoDate), "The date payslip was last updated."),
  firstName: field(Optional(Schema.String), "Employee first name."),
  lastName: field(Optional(Schema.String), "Employee last name."),
  totalEarnings: field(Optional(Schema.Finite), "Total earnings before any deductions."),
  grossEarnings: field(Optional(Schema.Finite), "Total earnings before any deductions."),
  totalPay: field(Optional(Schema.Finite), "The employee net pay."),
  totalEmployerTaxes: field(Optional(Schema.Finite), "The employer's tax obligation."),
  totalEmployeeTaxes: field(
    Optional(Schema.Finite),
    "The part of an employee's earnings that is deducted for tax purposes.",
  ),
  totalDeductions: field(
    Optional(Schema.Finite),
    "Total amount subtracted from an employee's earnings to reach total pay.",
  ),
  totalReimbursements: field(
    Optional(Schema.Finite),
    "Total reimbursements are nontaxable payments to an employee used to repay out-of-pocket expenses when the person incurs those expenses through employment.",
  ),
  totalStatutoryDeductions: field(
    Optional(Schema.Finite),
    "Total amounts required by law to subtract from the employee's earnings.",
  ),
  totalSuperannuation: field(
    Optional(Schema.Finite),
    "Benefits (also called fringe benefits, perquisites or perks) are various non-earnings compensations provided to employees in addition to their normal earnings or salaries.",
  ),
  bacsHash: field(Optional(Schema.String), "BACS Service User Number."),
  paymentMethod: field(Optional(Schema.String), "The payment method code."),
  earningsLines: field(Optional(Json), "Earnings Lines."),
  leaveEarningsLines: field(Optional(Json), "Leave Earnings Lines."),
  timesheetEarningsLines: field(Optional(Json), "Timesheet Earnings Lines."),
  deductionLines: field(Optional(Json), "Deduction Lines."),
  reimbursementLines: field(Optional(Json), "Reimbursement Lines."),
  leaveAccrualLines: field(Optional(Json), "Leave Accrual Lines."),
  superannuationLines: field(Optional(Json), "Superannuation Lines."),
  paymentLines: field(Optional(Json), "Payment Lines."),
  employeeTaxLines: field(Optional(Json), "Employee Tax Lines."),
  employerTaxLines: field(Optional(Json), "Employer Tax Lines."),
  statutoryDeductionLines: field(Optional(Json), "Statutory Deduction Lines."),
  taxSettings: field(
    Optional(
      Schema.Struct({
        periodUnits: field(Optional(Schema.Finite), "The number of units for the period type."),
        periodType: field(Optional(Schema.String), "The type of period ('weeks' or 'months')."),
        taxCode: field(Optional(Schema.String), "Tax Code."),
        specialTaxRate: field(Optional(Schema.Finite), "Tax rate for STC and WT."),
        lumpSumTaxCode: field(Optional(Schema.String), "Tax code for a lump sum amount."),
        lumpSumAmount: field(Optional(Schema.String), "The total of the lump sum amount."),
      }),
    ),
    "Tax Settings.",
  ),
  grossEarningsHistory: field(
    Optional(
      Schema.Struct({
        daysPaid: field(
          Optional(Schema.Finite),
          "Number of days the employee worked in the pay period (0 - 365).",
        ),
        unpaidWeeks: field(
          Optional(Schema.Finite),
          "Number of full weeks the employee didn't work in the pay period (0 - 52).",
        ),
      }),
    ),
    "Gross Earnings History.",
  ),
};

export const NzPayslipSchema = Schema.Struct({ ...NzPayslipFields, readAt: snapshotReadAt })
  .annotate({ description: "NZ payslips, with their lines." })
  .pipe(Iceberg.identifier("paySlipID"));

export const NzTimesheetFields = {
  timesheetID: field(Schema.String, "The Xero identifier for a Timesheet."),
  payrollCalendarID: field(
    Optional(Schema.String),
    "The Xero identifier for the Payroll Calendar that the Timesheet applies to.",
  ),
  employeeID: field(
    Optional(Schema.String),
    "The Xero identifier for the Employee that the Timesheet is for.",
  ),
  startDate: field(Optional(IsoDate), "The Start Date of the Timesheet period (YYYY-MM-DD)."),
  endDate: field(Optional(IsoDate), "The End Date of the Timesheet period (YYYY-MM-DD)."),
  status: field(Optional(Schema.String), "Status of the timesheet."),
  totalHours: field(Optional(Schema.Finite), "The Total Hours of the Timesheet."),
  updatedDateUTC: field(
    Optional(IsoDate),
    "The UTC date time that the Timesheet was last updated.",
  ),
  timesheetLines: field(Optional(Json), "Timesheet Lines."),
};

export const NzTimesheetSchema = Schema.Struct({ ...NzTimesheetFields, readAt: snapshotReadAt })
  .annotate({ description: "NZ payroll timesheets." })
  .pipe(Iceberg.identifier("timesheetID"));

export const NzSettingsFields = {
  accounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          accountID: field(Optional(Schema.String), "The Xero identifier for Settings."),
          type: field(Optional(Schema.String), "The assigned AccountType."),
          code: field(Optional(Schema.String), "A unique 3 digit number for each Account."),
          name: field(Optional(Schema.String), "Name of the Account."),
        }),
      ),
    ),
    "Accounts payroll posts to.",
  ),
  employeeGroupsTrackingCategoryID: field(
    Optional(Schema.String),
    "Tracking category used for employee groups.",
  ),
  timesheetTrackingCategoryID: field(
    Optional(Schema.String),
    "Tracking category used on timesheets.",
  ),
};

export const NzSettingsSchema = Schema.Struct({
  id: field(Schema.String, "Always `settings`. The table has one row."),
  ...NzSettingsFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ payroll settings: accounts and tracking categories." })
  .pipe(Iceberg.identifier("id"));

export const NzEmployeeTaxFields = {
  taxCode: field(Optional(Schema.String), "Tax Code."),
  specialTaxRatePercentage: field(Optional(Schema.Finite), "Special tax rate percentage."),
  hasSpecialStudentLoanRate: field(
    Optional(Schema.Boolean),
    "Does the employee have a special student loan rate?.",
  ),
  specialStudentLoanRatePercentage: field(
    Optional(Schema.Finite),
    "The employee student loan rate percentage.",
  ),
  isEligibleForKiwiSaver: field(
    Optional(Schema.Boolean),
    "The employee eligibility for KiwiSaver.",
  ),
  esctRatePercentage: field(
    Optional(Schema.Finite),
    "Employer superannuation contribution tax rate.",
  ),
  kiwiSaverContributions: field(
    Optional(Schema.String),
    "Contribution Option which can be 'MakeContributions' 'OptOut', 'OnAContributionsHoliday', 'OnASavingsSuspension', 'NotCurrentlyAKiwiSaverMember' for employees without a KiwiSaver membership.",
  ),
  kiwiSaverStatus: field(Optional(Schema.String), "KiwiSaver eligibility."),
  kiwiSaverEmployeeContributionRatePercentage: field(
    Optional(Schema.Finite),
    "Employee Contribution percentage.",
  ),
  kiwiSaverEmployerContributionRatePercentage: field(
    Optional(Schema.Finite),
    "Employer Contribution percentage.",
  ),
  kiwiSaverEmployerSalarySacrificeContributionRatePercentage: field(
    Optional(Schema.Finite),
    "Employer Contribution through Salary Sacrifice percentage.",
  ),
  kiwiSaverOptOutDate: field(Optional(IsoDate), "Opt Out Date."),
  kiwiSaverContributionHolidayEndDate: field(
    Optional(IsoDate),
    "Contribution holiday expiry date or end date.",
  ),
  hasStudentLoanBalance: field(
    Optional(Schema.Boolean),
    "Does the employee have a remaining student loan balance? Set a remaining balance if you have received a letter from IR.",
  ),
  studentLoanBalance: field(
    Optional(Schema.Finite),
    "The employee's student loan balance shown on the letter from IR.",
  ),
  studentLoanAsAt: field(Optional(IsoDate), "The date of the letter from IR."),
  registeredForGST: field(
    Optional(Schema.Boolean),
    "Is the employee registered for GST? Required in POST requests when taxCode is WT.",
  ),
};

export const NzEmployeeTaxSchema = Schema.Struct({
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...NzEmployeeTaxFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ employee tax settings, one row per employee." })
  .pipe(Iceberg.identifier("employeeID"));

export const NzEmployeeLeaveFields = {
  leaveID: field(Schema.String, "The Xero identifier for LeaveType."),
  leaveTypeID: field(Optional(Schema.String), "The Xero identifier for LeaveType."),
  description: field(Optional(Schema.String), "The description of the leave (max length = 50)."),
  startDate: field(Optional(IsoDate), "Start date of the leave (YYYY-MM-DD)."),
  endDate: field(Optional(IsoDate), "End date of the leave (YYYY-MM-DD)."),
  periods: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          periodStartDate: field(Optional(IsoDate), "The Pay Period Start Date (YYYY-MM-DD)."),
          periodEndDate: field(Optional(IsoDate), "The Pay Period End Date (YYYY-MM-DD)."),
          numberOfUnits: field(Optional(Schema.Finite), "The Number of Units for the leave."),
          numberOfUnitsTaken: field(
            Optional(Schema.Finite),
            "The number of units taken for the leave.",
          ),
          typeOfUnits: field(Optional(Schema.String), "The type of units paid for the leave."),
          typeOfUnitsTaken: field(
            Optional(Schema.String),
            "The type of units taken for the leave.",
          ),
          periodStatus: field(Optional(Schema.String), "Status of leave."),
        }),
      ),
    ),
    "The leave period information.",
  ),
  updatedDateUTC: field(Optional(IsoDate), "UTC timestamp of last update to the leave type note."),
};

export const NzEmployeeLeaveSchema = Schema.Struct({
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...NzEmployeeLeaveFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ employee leave, with its periods." })
  .pipe(Iceberg.identifier("leaveID"));

export const NzEmployeeLeaveBalanceFields = {
  name: field(Optional(Schema.String), "Name of the leave type."),
  leaveTypeID: field(Optional(Schema.String), "The Xero identifier for leave type."),
  balance: field(
    Optional(Schema.Finite),
    "The employees current balance for the corresponding leave type.",
  ),
  typeOfUnits: field(Optional(Schema.String), "The type of the units of the leave."),
};

export const NzEmployeeLeaveBalanceSchema = Schema.Struct({
  id: field(Schema.String, "`employeeID|leaveTypeID`."),
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...NzEmployeeLeaveBalanceFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ employee leave balances." })
  .pipe(Iceberg.identifier("id"));

export const NzEmployeeLeaveTypeFields = {
  leaveTypeID: field(Optional(Schema.String), "The Xero identifier for leave type."),
  scheduleOfAccrual: field(Optional(Schema.String), "The schedule of accrual."),
  unitsAccruedAnnually: field(
    Optional(Schema.Finite),
    "The number of units accrued for the leave annually.",
  ),
  typeOfUnitsToAccrue: field(
    Optional(Schema.String),
    "The type of units accrued for the leave annually.",
  ),
  maximumToAccrue: field(
    Optional(Schema.Finite),
    "The maximum number of units that can be accrued for the leave.",
  ),
  openingBalance: field(
    Optional(Schema.Finite),
    "The initial number of units assigned when the leave was added to the employee.",
  ),
  openingBalanceTypeOfUnits: field(
    Optional(Schema.String),
    "The type of units for the opening balance.",
  ),
  rateAccruedHourly: field(Optional(Schema.Finite), "Not supported in Payroll NZ."),
  percentageOfGrossEarnings: field(
    Optional(Schema.Finite),
    "Specific for scheduleOfAccrual having percentage of gross earnings.",
  ),
  includeHolidayPayEveryPay: field(Optional(Schema.Boolean), "Specific to Holiday pay."),
  showAnnualLeaveInAdvance: field(Optional(Schema.Boolean), "Specific to Annual Leave."),
  annualLeaveTotalAmountPaid: field(Optional(Schema.Finite), "Specific to Annual Leave."),
  scheduleOfAccrualDate: field(
    Optional(IsoDate),
    "The date when an employee becomes entitled to their accrual.",
  ),
};

export const NzEmployeeLeaveTypeSchema = Schema.Struct({
  id: field(Schema.String, "`employeeID|leaveTypeID`."),
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...NzEmployeeLeaveTypeFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ leave types set up for each employee." })
  .pipe(Iceberg.identifier("id"));

export const NzEmployeePayTemplateFields = {
  employeeID: field(Schema.String, "Unique identifier for the employee."),
  earningTemplates: field(Optional(Json), "Earning Templates."),
};

export const NzEmployeePayTemplateSchema = Schema.Struct({
  ...NzEmployeePayTemplateFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ employee pay templates, one row per employee." })
  .pipe(Iceberg.identifier("employeeID"));

export const NzSalaryAndWageFields = {
  salaryAndWagesID: field(Schema.String, "Xero unique identifier for a salary and wages record."),
  earningsRateID: field(Optional(Schema.String), "Xero unique identifier for an earnings rate."),
  numberOfUnitsPerWeek: field(
    Optional(Schema.Finite),
    "The Number of Units per week for the corresponding salary and wages.",
  ),
  ratePerUnit: field(
    Optional(Schema.Finite),
    "The rate of each unit for the corresponding salary and wages.",
  ),
  numberOfUnitsPerDay: field(
    Optional(Schema.Finite),
    "The Number of Units per day for the corresponding salary and wages.",
  ),
  daysPerWeek: field(Optional(Schema.Finite), "The days per week for the salary."),
  effectiveFrom: field(
    Optional(IsoDate),
    "The effective date of the corresponding salary and wages.",
  ),
  annualSalary: field(Optional(Schema.Finite), "The annual salary."),
  status: field(
    Optional(Schema.String),
    "The current status of the corresponding salary and wages.",
  ),
  paymentType: field(
    Optional(Schema.String),
    "The type of the payment of the corresponding salary and wages.",
  ),
  workPatternType: field(
    Optional(Schema.String),
    "The type of the Working Pattern of the corresponding salary and wages.",
  ),
};

export const NzSalaryAndWageSchema = Schema.Struct({
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...NzSalaryAndWageFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ employee salary and wages." })
  .pipe(Iceberg.identifier("salaryAndWagesID"));

export const NzStatutoryDeductionFields = {
  id: field(Schema.String, "The Xero identifier for earnings order."),
  name: field(Optional(Schema.String), "Name of the earnings order."),
  statutoryDeductionCategory: field(Optional(Schema.String), "Statutory Deduction Category."),
  liabilityAccountId: field(Optional(Schema.String), "Xero identifier for Liability Account."),
  currentRecord: field(Optional(Schema.Boolean), "Identifier of a record is active or not."),
};

export const NzStatutoryDeductionSchema = Schema.Struct({
  ...NzStatutoryDeductionFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ payroll statutory deductions." })
  .pipe(Iceberg.identifier("id"));

export const NzSuperannuationFields = {
  id: field(Schema.String, "The Xero identifier for superannuation."),
  name: field(Optional(Schema.String), "Name of the superannuations."),
  category: field(Optional(Schema.String), "Superannuations Category type."),
  liabilityAccountId: field(Optional(Schema.String), "Xero identifier for Liability Account."),
  expenseAccountId: field(Optional(Schema.String), "Xero identifier for Expense Account."),
  calculationTypeNZ: field(
    Optional(Schema.String),
    "Calculation Type of the superannuation either FixedAmount or PercentageOfTaxableEarnings.",
  ),
  standardAmount: field(Optional(Schema.Finite), "Standard amount of the superannuation."),
  percentage: field(
    Optional(Schema.Finite),
    "Percentage of Taxable Earnings of the superannuation.",
  ),
  companyMax: field(Optional(Schema.Finite), "Company Maximum amount of the superannuation."),
  currentRecord: field(Optional(Schema.Boolean), "Identifier of a record is active or not."),
};

export const NzSuperannuationSchema = Schema.Struct({
  ...NzSuperannuationFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ payroll superannuation (KiwiSaver and others)." })
  .pipe(Iceberg.identifier("id"));

export const NzEmployeeOpeningBalanceFields = {
  periodEndDate: field(Optional(IsoDate), "The opening balance period end date."),
  daysPaid: field(Optional(Schema.Finite), "The paid number of days."),
  unpaidWeeks: field(Optional(Schema.Finite), "The number of unpaid weeks."),
  grossEarnings: field(Optional(Schema.Finite), "The gross earnings during the period."),
};

export const NzEmployeeOpeningBalanceSchema = Schema.Struct({
  id: field(Schema.String, "`employeeID|periodEndDate`."),
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...NzEmployeeOpeningBalanceFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ employee opening balances." })
  .pipe(Iceberg.identifier("id"));

export const NzEmployeeWorkingPatternFields = {
  payeeWorkingPatternID: field(
    Schema.String,
    "The Xero identifier for for Employee working pattern.",
  ),
  effectiveFrom: field(
    Optional(IsoDate),
    "The effective date of the corresponding salary and wages.",
  ),
};

export const NzEmployeeWorkingPatternSchema = Schema.Struct({
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...NzEmployeeWorkingPatternFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "NZ employee working patterns." })
  .pipe(Iceberg.identifier("payeeWorkingPatternID"));
