import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { IsoDate, field, Json, Optional, snapshotReadAt } from "./shared";

export const UkEmployeeFields = {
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
  niCategory: field(Optional(Schema.String), "Ni Category."),
  niCategories: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          startDate: field(Optional(IsoDate), "The start date of the NI category (YYYY-MM-DD)."),
          niCategory: field(Optional(Schema.String), "Ni Category."),
          niCategoryID: field(
            Optional(Schema.Finite),
            "Xero unique identifier for the NI category.",
          ),
          dateFirstEmployedAsCivilian: field(
            Optional(IsoDate),
            "The date in which the employee was first employed as a civilian (YYYY-MM-DD).",
          ),
          workplacePostcode: field(Optional(Schema.String), "The workplace postcode."),
        }),
      ),
    ),
    "The employee's NI categories.",
  ),
  isOffPayrollWorker: field(
    Optional(Schema.Boolean),
    "Whether the employee is an off payroll worker.",
  ),
  contracts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          startDate: field(Optional(IsoDate), "The contract start date of the employee."),
          employmentStatus: field(Optional(Schema.String), "Employment Status."),
          contractType: field(Optional(Schema.String), "Contract Type."),
          publicKey: field(Optional(Schema.String), "The public key of the contract."),
          isFixedTerm: field(
            Optional(Schema.Boolean),
            "Describes whether the contract is fixed term (required if trying to create Fixed term contract).",
          ),
          fixedTermEndDate: field(Optional(IsoDate), "The fixed term end date of the employee."),
          developmentalRoleDetails: field(
            Optional(
              Schema.Struct({
                startDate: field(Optional(IsoDate), "The start date of the developmental role."),
                endDate: field(Optional(IsoDate), "The end date of the developmental role."),
                developmentalRole: field(
                  Optional(Schema.String),
                  "The developmental role type - 'Apprentice' is the only supported role currently.",
                ),
                publicKey: field(
                  Optional(Schema.String),
                  "The public key of the developmental role.",
                ),
              }),
            ),
            "Developmental Role Details.",
          ),
        }),
      ),
    ),
    "The employee's contracts.",
  ),
};

export const UkEmployeeSchema = Schema.Struct({ ...UkEmployeeFields, readAt: snapshotReadAt })
  .annotate({ description: "UK payroll employees." })
  .pipe(Iceberg.identifier("employeeID"));

export const UkEarningsRateFields = {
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

export const UkEarningsRateSchema = Schema.Struct({
  ...UkEarningsRateFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK payroll earnings rates." })
  .pipe(Iceberg.identifier("earningsRateID"));

export const UkDeductionFields = {
  deductionId: field(Schema.String, "The Xero identifier for Deduction."),
  deductionName: field(Optional(Schema.String), "Name of the deduction."),
  deductionCategory: field(Optional(Schema.String), "Deduction Category type."),
  liabilityAccountId: field(Optional(Schema.String), "Xero identifier for Liability Account."),
  currentRecord: field(Optional(Schema.Boolean), "Identifier of a record is active or not."),
  standardAmount: field(Optional(Schema.Finite), "Standard amount of the deduction."),
  reducesSuperLiability: field(Optional(Schema.Boolean), "Identifier of reduces super liability."),
  reducesTaxLiability: field(Optional(Schema.Boolean), "Identifier of reduces tax liability."),
  calculationType: field(
    Optional(Schema.String),
    "Determine the calculation type whether fixed amount or percentage of gross.",
  ),
  percentage: field(Optional(Schema.Finite), "Percentage of gross."),
  subjectToNIC: field(Optional(Schema.Boolean), "Identifier of subject To NIC."),
  subjectToTax: field(Optional(Schema.Boolean), "Identifier of subject To Tax."),
  isReducedByBasicRate: field(
    Optional(Schema.Boolean),
    "Identifier of reduced by basic rate applicable or not.",
  ),
  applyToPensionCalculations: field(
    Optional(Schema.Boolean),
    "Identifier for apply to pension calculations.",
  ),
  isCalculatingOnQualifyingEarnings: field(
    Optional(Schema.Boolean),
    "Identifier of calculating on qualifying earnings.",
  ),
  isPension: field(Optional(Schema.Boolean), "Identifier of applicable for pension or not."),
};

export const UkDeductionSchema = Schema.Struct({ ...UkDeductionFields, readAt: snapshotReadAt })
  .annotate({ description: "UK payroll deductions." })
  .pipe(Iceberg.identifier("deductionId"));

export const UkLeaveTypeFields = {
  leaveID: field(Optional(Schema.String), "Xero unique identifier for the leave."),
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
  isStatutoryLeave: field(
    Optional(Schema.Boolean),
    "Shows whether the leave type is a statutory leave type or not.",
  ),
};

export const UkLeaveTypeSchema = Schema.Struct({ ...UkLeaveTypeFields, readAt: snapshotReadAt })
  .annotate({ description: "UK payroll leave types." })
  .pipe(Iceberg.identifier("leaveTypeID"));

export const UkReimbursementFields = {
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
};

export const UkReimbursementSchema = Schema.Struct({
  ...UkReimbursementFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK payroll reimbursements." })
  .pipe(Iceberg.identifier("reimbursementID"));

export const UkPayRunCalendarFields = {
  payrollCalendarID: field(Schema.String, "Xero unique identifier for the payroll calendar."),
  name: field(Optional(Schema.String), "Name of the calendar."),
  calendarType: field(Optional(Schema.String), "Type of the calendar."),
  periodStartDate: field(Optional(IsoDate), "Period start date of the calendar."),
  periodEndDate: field(Optional(IsoDate), "Period end date of the calendar."),
  paymentDate: field(Optional(IsoDate), "Payment date of the calendar."),
  updatedDateUTC: field(
    Optional(IsoDate),
    "UTC timestamp of the last update to the pay run calendar.",
  ),
};

export const UkPayRunCalendarSchema = Schema.Struct({
  ...UkPayRunCalendarFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK payroll pay run calendars." })
  .pipe(Iceberg.identifier("payrollCalendarID"));

export const UkPayRunFields = {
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
  calendarType: field(Optional(Schema.String), "Calendar type of the pay run."),
  postedDateTime: field(Optional(IsoDate), "Posted date time of the pay run."),
};

export const UkPayRunSchema = Schema.Struct({ ...UkPayRunFields, readAt: snapshotReadAt })
  .annotate({ description: "UK payroll pay runs. Payslips are in their own table." })
  .pipe(Iceberg.identifier("payRunID"));

export const UkPayslipFields = {
  paySlipID: field(Schema.String, "The Xero identifier for a Payslip."),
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
  totalCourtOrders: field(
    Optional(Schema.Finite),
    "Total amounts required by law to subtract from the employee's earnings.",
  ),
  totalBenefits: field(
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
  benefitLines: field(Optional(Json), "Benefit Lines."),
  paymentLines: field(Optional(Json), "Payment Lines."),
  employeeTaxLines: field(Optional(Json), "Employee Tax Lines."),
  employerTaxLines: field(Optional(Json), "Employer Tax Lines."),
  courtOrderLines: field(Optional(Json), "Court Order Lines."),
};

export const UkPayslipSchema = Schema.Struct({ ...UkPayslipFields, readAt: snapshotReadAt })
  .annotate({ description: "UK payslips, with their lines." })
  .pipe(Iceberg.identifier("paySlipID"));

export const UkTimesheetFields = {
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

export const UkTimesheetSchema = Schema.Struct({ ...UkTimesheetFields, readAt: snapshotReadAt })
  .annotate({ description: "UK payroll timesheets." })
  .pipe(Iceberg.identifier("timesheetID"));

export const UkSettingsFields = {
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

export const UkSettingsSchema = Schema.Struct({
  id: field(Schema.String, "Always `settings`. The table has one row."),
  ...UkSettingsFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK payroll settings: accounts and tracking categories." })
  .pipe(Iceberg.identifier("id"));

export const UkEmployeeTaxFields = {
  starterType: field(Optional(Schema.String), "The Starter type."),
  starterDeclaration: field(Optional(Schema.String), "Starter declaration."),
  taxCode: field(Optional(Schema.String), "The Tax code."),
  w1M1: field(Optional(Schema.Boolean), "Describes whether the tax settings is W1M1."),
  previousTaxablePay: field(Optional(Schema.Finite), "The previous taxable pay."),
  previousTaxPaid: field(Optional(Schema.Finite), "The tax amount previously paid."),
  studentLoanDeduction: field(
    Optional(Schema.String),
    "The employee's student loan deduction type.",
  ),
  hasPostGraduateLoans: field(
    Optional(Schema.Boolean),
    "Describes whether the employee has post graduate loans.",
  ),
  isDirector: field(Optional(Schema.Boolean), "Describes whether the employee is director."),
  directorshipStartDate: field(Optional(IsoDate), "The directorship start date."),
  nicCalculationMethod: field(Optional(Schema.String), "NICs calculation method."),
};

export const UkEmployeeTaxSchema = Schema.Struct({
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...UkEmployeeTaxFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK employee tax settings, one row per employee." })
  .pipe(Iceberg.identifier("employeeID"));

export const UkEmployeeLeaveFields = {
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
          periodStatus: field(Optional(Schema.String), "Period Status."),
        }),
      ),
    ),
    "The leave period information.",
  ),
  updatedDateUTC: field(Optional(IsoDate), "UTC timestamp of last update to the leave type note."),
};

export const UkEmployeeLeaveSchema = Schema.Struct({
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...UkEmployeeLeaveFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK employee leave, with its periods." })
  .pipe(Iceberg.identifier("leaveID"));

export const UkEmployeeLeaveBalanceFields = {
  name: field(Optional(Schema.String), "Name of the leave type."),
  leaveTypeID: field(Optional(Schema.String), "The Xero identifier for leave type."),
  balance: field(
    Optional(Schema.Finite),
    "The employees current balance for the corresponding leave type.",
  ),
  typeOfUnits: field(Optional(Schema.String), "The type of the units of the leave."),
};

export const UkEmployeeLeaveBalanceSchema = Schema.Struct({
  id: field(Schema.String, "`employeeID|leaveTypeID`."),
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...UkEmployeeLeaveBalanceFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK employee leave balances." })
  .pipe(Iceberg.identifier("id"));

export const UkEmployeeLeaveTypeFields = {
  leaveTypeID: field(Optional(Schema.String), "The Xero identifier for leave type."),
  scheduleOfAccrual: field(Optional(Schema.String), "The schedule of accrual."),
  hoursAccruedAnnually: field(
    Optional(Schema.Finite),
    "The number of hours accrued for the leave annually.",
  ),
  maximumToAccrue: field(
    Optional(Schema.Finite),
    "The maximum number of hours that can be accrued for the leave.",
  ),
  openingBalance: field(
    Optional(Schema.Finite),
    "The initial number of hours assigned when the leave was added to the employee.",
  ),
  rateAccruedHourly: field(
    Optional(Schema.Finite),
    "The number of hours added to the leave balance for every hour worked by the employee.",
  ),
  scheduleOfAccrualDate: field(
    Optional(IsoDate),
    "The date when an employee becomes entitled to their accrual.",
  ),
};

export const UkEmployeeLeaveTypeSchema = Schema.Struct({
  id: field(Schema.String, "`employeeID|leaveTypeID`."),
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...UkEmployeeLeaveTypeFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK leave types set up for each employee." })
  .pipe(Iceberg.identifier("id"));

export const UkEmployeePayTemplateFields = {
  employeeID: field(Schema.String, "Unique identifier for the employee."),
  earningTemplates: field(Optional(Json), "Earning Templates."),
};

export const UkEmployeePayTemplateSchema = Schema.Struct({
  ...UkEmployeePayTemplateFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK employee pay templates, one row per employee." })
  .pipe(Iceberg.identifier("employeeID"));

export const UkSalaryAndWageFields = {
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
};

export const UkSalaryAndWageSchema = Schema.Struct({
  employeeID: field(Schema.String, "Employee ID, in the employees table."),
  ...UkSalaryAndWageFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK employee salary and wages." })
  .pipe(Iceberg.identifier("salaryAndWagesID"));

export const UkBenefitFields = {
  id: field(Schema.String, "Unique identifier in Xero."),
  name: field(Optional(Schema.String), "Name of the employer pension."),
  category: field(Optional(Schema.String), "Category type of the employer pension."),
  liabilityAccountId: field(Optional(Schema.String), "Xero identifier for Liability Account."),
  expenseAccountId: field(Optional(Schema.String), "Xero identifier for Expense Account."),
  standardAmount: field(Optional(Schema.Finite), "Standard amount of the employer pension."),
  percentage: field(Optional(Schema.Finite), "Percentage of gross of the employer pension."),
  calculationType: field(
    Optional(Schema.String),
    "Calculation Type of the employer pension (FixedAmount or PercentageOfGross).",
  ),
  currentRecord: field(Optional(Schema.Boolean), "Identifier of a record is active or not."),
  subjectToNIC: field(Optional(Schema.Boolean), "Identifier of subject To NIC."),
  subjectToPension: field(Optional(Schema.Boolean), "Identifier of subject To pension."),
  subjectToTax: field(Optional(Schema.Boolean), "Identifier of subject To Tax."),
  isCalculatingOnQualifyingEarnings: field(
    Optional(Schema.Boolean),
    "Identifier of calculating on qualifying earnings.",
  ),
  showBalanceToEmployee: field(Optional(Schema.Boolean), "Display the balance to employee."),
};

export const UkBenefitSchema = Schema.Struct({ ...UkBenefitFields, readAt: snapshotReadAt })
  .annotate({ description: "UK payroll benefits, such as pensions." })
  .pipe(Iceberg.identifier("id"));

export const UkEarningsOrderFields = {
  id: field(Schema.String, "Xero unique identifier for an earning rate."),
  name: field(Optional(Schema.String), "Name of the earning order."),
  statutoryDeductionCategory: field(Optional(Schema.String), "Statutory Deduction Category."),
  liabilityAccountId: field(Optional(Schema.String), "Xero identifier for Liability Account."),
  currentRecord: field(Optional(Schema.Boolean), "Identifier of a record is active or not."),
};

export const UkEarningsOrderSchema = Schema.Struct({
  ...UkEarningsOrderFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK payroll earnings orders (court orders)." })
  .pipe(Iceberg.identifier("id"));

export const UkStatutoryLeaveFields = {
  statutoryLeaveID: field(Schema.String, "The unique identifier (guid) of a statutory leave."),
  employeeID: field(Optional(Schema.String), "The unique identifier (guid) of the employee."),
  type: field(Optional(Schema.String), "The category of statutory leave."),
  startDate: field(Optional(IsoDate), "The date when the leave starts."),
  endDate: field(Optional(IsoDate), "The date when the leave ends."),
  isEntitled: field(Optional(Schema.Boolean), "Whether the leave was entitled to receive payment."),
  status: field(Optional(Schema.String), "The status of the leave."),
};

export const UkStatutoryLeaveSchema = Schema.Struct({
  ...UkStatutoryLeaveFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "UK statutory leave per employee, such as sick or parental leave." })
  .pipe(Iceberg.identifier("statutoryLeaveID"));
