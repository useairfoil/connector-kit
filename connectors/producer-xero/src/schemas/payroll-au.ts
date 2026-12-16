import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { DotNetDate, field, Json, Optional, readAt, snapshotReadAt } from "./shared";

export const AuEmployeeFields = {
  FirstName: field(Optional(Schema.String), "First name of employee."),
  LastName: field(Optional(Schema.String), "Last name of employee."),
  DateOfBirth: field(Optional(DotNetDate), "Date of birth of the employee (YYYY-MM-DD)."),
  HomeAddress: field(
    Optional(
      Schema.Struct({
        AddressLine1: field(Optional(Schema.String), "Address line 1 for employee home address."),
        AddressLine2: field(Optional(Schema.String), "Address line 2 for employee home address."),
        City: field(Optional(Schema.String), "Suburb for employee home address."),
        Region: field(Optional(Schema.String), "Region."),
        PostalCode: field(Optional(Schema.String), "PostCode for employee home address."),
        Country: field(Optional(Schema.String), "Country of HomeAddress."),
      }),
    ),
    "Home Address.",
  ),
  StartDate: field(Optional(DotNetDate), "Start date for an employee (YYYY-MM-DD)."),
  Title: field(Optional(Schema.String), "Title of the employee."),
  MiddleNames: field(Optional(Schema.String), "Middle name(s) of the employee."),
  Email: field(Optional(Schema.String), "The email address for the employee."),
  Gender: field(Optional(Schema.String), "The employee’s gender."),
  Phone: field(Optional(Schema.String), "Employee phone number."),
  Mobile: field(Optional(Schema.String), "Employee mobile number."),
  TwitterUserName: field(Optional(Schema.String), "Employee’s twitter name."),
  IsAuthorisedToApproveLeave: field(
    Optional(Schema.Boolean),
    "Authorised to approve other employees' leave requests.",
  ),
  IsAuthorisedToApproveTimesheets: field(
    Optional(Schema.Boolean),
    "Authorised to approve timesheets.",
  ),
  JobTitle: field(Optional(Schema.String), "JobTitle of the employee."),
  Classification: field(Optional(Schema.String), "Employees classification."),
  OrdinaryEarningsRateID: field(
    Optional(Schema.String),
    "Xero unique identifier for earnings rate.",
  ),
  PayrollCalendarID: field(
    Optional(Schema.String),
    "Xero unique identifier for payroll calendar for the employee.",
  ),
  EmployeeGroupName: field(
    Optional(Schema.String),
    "The Employee Group allows you to report on payroll expenses and liabilities for each group of employees.",
  ),
  EmployeeID: field(Schema.String, "Xero unique identifier for an Employee."),
  TerminationDate: field(Optional(DotNetDate), "Employee Termination Date (YYYY-MM-DD)."),
  TerminationReason: field(
    Optional(Schema.String),
    "* `V` Voluntary cessation - An employee resignation, retirement, domestic or pressing necessity or abandonment of employment * `I` Ill health - An employee resignation due to medical condition that prevents the continuation of employment, such as for illness, ill-health, medical unfitness or total permanent disability * `D` Deceased - The death of an employee * `R` Redundancy - An employer-initiated termination of employment due to a genuine redundancy or approved early retirement scheme * `F` Dismissal - An employer-initiated termination of employment due to dismissal, inability to perform the required work, misconduct or inefficiency * `C` Contract cessation - The natural conclusion of a limited employment relationship due to contract/engagement duration or task completion, seasonal work completion, or to cease casuals that are no longer required * `T` Transfer - The administrative arrangements performed to transfer employees across payroll systems, move them temporarily to another employer (machinery of government for public servants), transfer of business, move them to outsourcing arrangements or other such technical activities.",
  ),
  PayTemplate: field(
    Optional(
      Schema.Struct({
        EarningsLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                EarningsRateID: field(Optional(Schema.String), "Xero unique id for earnings rate."),
                CalculationType: field(Optional(Schema.String), "Calculation Type."),
                AnnualSalary: field(Optional(Schema.Finite), "Annual salary for earnings line."),
                NumberOfUnitsPerWeek: field(
                  Optional(Schema.Finite),
                  "Number of units for earning line.",
                ),
                RatePerUnit: field(Optional(Schema.Finite), "Rate per unit of the EarningsLine."),
                NormalNumberOfUnits: field(
                  Optional(Schema.Finite),
                  "Normal number of units for EarningsLine.",
                ),
                Amount: field(Optional(Schema.Finite), "Earnings rate amount."),
                NumberOfUnits: field(Optional(Schema.Finite), "Earnings rate number of units."),
                FixedAmount: field(Optional(Schema.Finite), "Earnings rate amount."),
              }),
            ),
          ),
          "Earnings Lines.",
        ),
        DeductionLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                DeductionTypeID: field(Optional(Schema.String), "Xero deduction type identifier."),
                CalculationType: field(Optional(Schema.String), "Calculation Type."),
                Amount: field(Optional(Schema.Finite), "Deduction type amount."),
                Percentage: field(Optional(Schema.Finite), "The Percentage of the Deduction."),
                NumberOfUnits: field(Optional(Schema.Finite), "Deduction number of units."),
              }),
            ),
          ),
          "Deduction Lines.",
        ),
        SuperLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                SuperMembershipID: field(Optional(Schema.String), "Xero super membership ID."),
                ContributionType: field(Optional(Schema.String), "Contribution Type."),
                CalculationType: field(Optional(Schema.String), "Calculation Type."),
                MinimumMonthlyEarnings: field(
                  Optional(Schema.Finite),
                  "Amount of minimum earnings.",
                ),
                ExpenseAccountCode: field(Optional(Schema.String), "Expense account code."),
                LiabilityAccountCode: field(Optional(Schema.String), "Liabilty account code."),
                Percentage: field(Optional(Schema.Finite), "Percentage for super line."),
                Amount: field(Optional(Schema.Finite), "Super membership amount."),
              }),
            ),
          ),
          "Super Lines.",
        ),
        ReimbursementLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                ReimbursementTypeID: field(
                  Optional(Schema.String),
                  "Xero reimbursement type identifier.",
                ),
                Amount: field(Optional(Schema.Finite), "Reimbursement type amount."),
                Description: field(
                  Optional(Schema.String),
                  "Reimbursement lines description (max length 50).",
                ),
                ExpenseAccount: field(Optional(Schema.String), "Reimbursement expense account."),
              }),
            ),
          ),
          "Reimbursement Lines.",
        ),
        LeaveLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                LeaveTypeID: field(Optional(Schema.String), "Xero leave type identifier."),
                CalculationType: field(Optional(Schema.String), "Calculation Type."),
                EntitlementFinalPayPayoutType: field(
                  Optional(Schema.String),
                  "Entitlement Final Pay Payout Type.",
                ),
                EmploymentTerminationPaymentType: field(
                  Optional(Schema.String),
                  "Employment Termination Payment Type.",
                ),
                IncludeSuperannuationGuaranteeContribution: field(
                  Optional(Schema.Boolean),
                  "Amount of leave line.",
                ),
                IsQualifyingEarnings: field(
                  Optional(Schema.Boolean),
                  "Boolean to determine if the leave line is considered as qualifying earnings for superannuation guarantee calculations.",
                ),
                NumberOfUnits: field(Optional(Schema.Finite), "Number of units for leave line."),
                AnnualNumberOfUnits: field(
                  Optional(Schema.Finite),
                  "Hours of leave accrued each year.",
                ),
                FullTimeNumberOfUnitsPerPeriod: field(
                  Optional(Schema.Finite),
                  "Normal ordinary earnings number of units for leave line.",
                ),
              }),
            ),
          ),
          "Leave Lines.",
        ),
      }),
    ),
    "Pay Template.",
  ),
  OpeningBalances: field(
    Optional(
      Schema.Struct({
        OpeningBalanceDate: field(Optional(DotNetDate), "Opening Balance Date."),
        Tax: field(Optional(Schema.String), "Opening Balance tax."),
        EarningsLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                EarningsRateID: field(Optional(Schema.String), "Xero unique id for earnings rate."),
                CalculationType: field(Optional(Schema.String), "Calculation Type."),
                AnnualSalary: field(Optional(Schema.Finite), "Annual salary for earnings line."),
                NumberOfUnitsPerWeek: field(
                  Optional(Schema.Finite),
                  "Number of units for earning line.",
                ),
                RatePerUnit: field(Optional(Schema.Finite), "Rate per unit of the EarningsLine."),
                NormalNumberOfUnits: field(
                  Optional(Schema.Finite),
                  "Normal number of units for EarningsLine.",
                ),
                Amount: field(Optional(Schema.Finite), "Earnings rate amount."),
                NumberOfUnits: field(Optional(Schema.Finite), "Earnings rate number of units."),
                FixedAmount: field(Optional(Schema.Finite), "Earnings rate amount."),
              }),
            ),
          ),
          "Earnings Lines.",
        ),
        DeductionLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                DeductionTypeID: field(Optional(Schema.String), "Xero deduction type identifier."),
                CalculationType: field(Optional(Schema.String), "Calculation Type."),
                Amount: field(Optional(Schema.Finite), "Deduction type amount."),
                Percentage: field(Optional(Schema.Finite), "The Percentage of the Deduction."),
                NumberOfUnits: field(Optional(Schema.Finite), "Deduction number of units."),
              }),
            ),
          ),
          "Deduction Lines.",
        ),
        SuperLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                SuperMembershipID: field(Optional(Schema.String), "Xero super membership ID."),
                ContributionType: field(Optional(Schema.String), "Contribution Type."),
                CalculationType: field(Optional(Schema.String), "Calculation Type."),
                MinimumMonthlyEarnings: field(
                  Optional(Schema.Finite),
                  "Amount of minimum earnings.",
                ),
                ExpenseAccountCode: field(Optional(Schema.String), "Expense account code."),
                LiabilityAccountCode: field(Optional(Schema.String), "Liabilty account code."),
                Percentage: field(Optional(Schema.Finite), "Percentage for super line."),
                Amount: field(Optional(Schema.Finite), "Super membership amount."),
              }),
            ),
          ),
          "Super Lines.",
        ),
        ReimbursementLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                ReimbursementTypeID: field(
                  Optional(Schema.String),
                  "Xero reimbursement type identifier.",
                ),
                Amount: field(Optional(Schema.Finite), "Reimbursement type amount."),
                Description: field(
                  Optional(Schema.String),
                  "Reimbursement lines description (max length 50).",
                ),
                ExpenseAccount: field(Optional(Schema.String), "Reimbursement expense account."),
              }),
            ),
          ),
          "Reimbursement Lines.",
        ),
        LeaveLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                LeaveTypeID: field(Optional(Schema.String), "Xero leave type identifier."),
                NumberOfUnits: field(Optional(Schema.Finite), "Number of units for leave line."),
              }),
            ),
          ),
          "Leave Lines.",
        ),
        PaidLeaveEarningsLines: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                LeaveTypeID: field(Optional(Schema.String), "Xero leave type identifier."),
                Amount: field(Optional(Schema.Finite), "Paid leave amount."),
                SGCAppliedLeaveLoadingAmount: field(
                  Optional(Schema.Finite),
                  "The amount of leave loading applied for the leave type that is subject to Superannuation Guarantee Contributions.",
                ),
                SGCExemptedLeaveLoadingAmount: field(
                  Optional(Schema.Finite),
                  "The amount of leave loading applied for the leave type that is exempt from Superannuation Guarantee Contributions.",
                ),
                ResetSTPCategorisation: field(
                  Optional(Schema.Boolean),
                  "Reset the STP categorisations for the leave type.",
                ),
              }),
            ),
          ),
          "Paid Leave Earnings Lines.",
        ),
      }),
    ),
    "Opening Balances.",
  ),
  TaxDeclaration: field(
    Optional(
      Schema.Struct({
        EmployeeID: field(Optional(Schema.String), "Address line 1 for employee home address."),
        EmploymentBasis: field(Optional(Schema.String), "Employment Basis."),
        TFNExemptionType: field(Optional(Schema.String), "T F N Exemption Type."),
        ABN: field(
          Optional(Schema.String),
          "11-digit Australian Business Number e.g 21006819692 or an empty string ('') to unset a previously set value.",
        ),
        AustralianResidentForTaxPurposes: field(
          Optional(Schema.Boolean),
          "If the employee is Australian resident for tax purposes.",
        ),
        ResidencyStatus: field(Optional(Schema.String), "Residency Status."),
        TaxScaleType: field(Optional(Schema.String), "Tax Scale Type."),
        WorkCondition: field(Optional(Schema.String), "Work Condition."),
        SeniorMaritalStatus: field(Optional(Schema.String), "Senior Marital Status."),
        TaxFreeThresholdClaimed: field(Optional(Schema.Boolean), "If tax free threshold claimed."),
        TaxOffsetEstimatedAmount: field(
          Optional(Schema.Finite),
          "If has tax offset estimated then the tax offset estimated amount.",
        ),
        HasHELPDebt: field(Optional(Schema.Boolean), "If employee has HECS or HELP debt."),
        HasSFSSDebt: field(Optional(Schema.Boolean), "If employee has financial supplement debt."),
        HasTradeSupportLoanDebt: field(
          Optional(Schema.Boolean),
          "If employee has trade support loan.",
        ),
        UpwardVariationTaxWithholdingAmount: field(
          Optional(Schema.Finite),
          "If the employee has requested that additional tax be withheld each pay run.",
        ),
        EligibleToReceiveLeaveLoading: field(
          Optional(Schema.Boolean),
          "If the employee is eligible to receive an additional percentage on top of ordinary earnings when they take leave (typically 17.5%).",
        ),
        ApprovedWithholdingVariationPercentage: field(
          Optional(Schema.Finite),
          "If the employee has approved withholding variation.",
        ),
        HasStudentStartupLoan: field(
          Optional(Schema.Boolean),
          "If the employee is eligible for student startup loan rules.",
        ),
        HasLoanOrStudentDebt: field(
          Optional(Schema.Boolean),
          "If the employee has any of the following loans or debts: Higher Education Loan Program (HELP/HECS), VET Student Loan (VSL), Financial Supplement (FS), Student Start-up Loan (SSL), or Trade Support Loan (TSL).",
        ),
        UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
        IncludeLeaveLoadingInQualifyingEarnings: field(
          Optional(Schema.Boolean),
          "Boolean to determine if leave loading is considered as qualifying earnings for superannuation guarantee calculations.",
        ),
      }),
    ),
    "Tax Declaration.",
  ),
  IncomeType: field(Optional(Schema.String), "Income Type."),
  EmploymentType: field(Optional(Schema.String), "Employment Type."),
  CountryOfResidence: field(Optional(Schema.String), "Country Of Residence."),
  IsSTP2Qualified: field(
    Optional(Schema.Boolean),
    "Indicates if the employee has been updated for STP Phase 2 compliance.",
  ),
  LeaveBalances: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          LeaveName: field(Optional(Schema.String), "The name of the leave type."),
          LeaveTypeID: field(
            Optional(Schema.String),
            "Identifier of the leave type (see PayItems).",
          ),
          NumberOfUnits: field(Optional(Schema.Finite), "The balance of the leave available."),
          TypeOfUnits: field(
            Optional(Schema.String),
            "The type of units as specified by the LeaveType (see PayItems).",
          ),
        }),
      ),
    ),
    "Leave Balances.",
  ),
  SuperMemberships: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          SuperMembershipID: field(
            Optional(Schema.String),
            "Xero unique identifier for Super membership.",
          ),
          SuperFundID: field(Optional(Schema.String), "Xero identifier for super fund."),
          EmployeeNumber: field(
            Optional(Schema.String),
            "The membership number assigned to the employee by the super fund.",
          ),
        }),
      ),
    ),
    "Super Memberships.",
  ),
  Status: field(Optional(Schema.String), "Status."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
};

export const AuEmployeeSchema = Schema.Struct({ ...AuEmployeeFields, readAt: readAt })
  .annotate({ description: "AU payroll employees." })
  .pipe(Iceberg.identifier("EmployeeID"));

export const AuLeaveApplicationFields = {
  LeaveApplicationID: field(Schema.String, "The Xero identifier for Payroll Employee."),
  EmployeeID: field(Optional(Schema.String), "The Xero identifier for Payroll Employee."),
  LeaveTypeID: field(Optional(Schema.String), "The Xero identifier for Leave Type."),
  Title: field(Optional(Schema.String), "The title of the leave."),
  StartDate: field(Optional(DotNetDate), "Start date of the leave (YYYY-MM-DD)."),
  EndDate: field(Optional(DotNetDate), "End date of the leave (YYYY-MM-DD)."),
  Description: field(Optional(Schema.String), "The Description of the Leave."),
  PayOutType: field(Optional(Schema.String), "Pay Out Type."),
  LeavePeriods: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          NumberOfUnits: field(Optional(Schema.Finite), "The Number of Units for the leave."),
          PayPeriodEndDate: field(Optional(DotNetDate), "The Pay Period End Date (YYYY-MM-DD)."),
          PayPeriodStartDate: field(
            Optional(DotNetDate),
            "The Pay Period Start Date (YYYY-MM-DD).",
          ),
          LeavePeriodStatus: field(Optional(Schema.String), "Leave Period Status."),
        }),
      ),
    ),
    "Leave Periods.",
  ),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
};

export const AuLeaveApplicationSchema = Schema.Struct({
  ...AuLeaveApplicationFields,
  readAt: readAt,
})
  .annotate({ description: "AU leave applications." })
  .pipe(Iceberg.identifier("LeaveApplicationID"));

export const AuEarningsRateFields = {
  Name: field(Optional(Schema.String), "Name of the earnings rate (max length = 100)."),
  AccountCode: field(Optional(Schema.String), "See Accounts."),
  TypeOfUnits: field(
    Optional(Schema.String),
    "Type of units used to record earnings (max length = 50).",
  ),
  IsExemptFromTax: field(
    Optional(Schema.Boolean),
    "Most payments are subject to tax, so you should only set this value if you are sure that a payment is exempt from PAYG withholding.",
  ),
  IsExemptFromSuper: field(
    Optional(Schema.Boolean),
    "See the ATO website for details of which payments are exempt from SGC.",
  ),
  IsReportableAsW1: field(
    Optional(Schema.Boolean),
    "Boolean to determine if the earnings rate is reportable or exempt from W1.",
  ),
  IsQualifyingEarnings: field(
    Optional(Schema.Boolean),
    "Boolean to determine if the earnings rate is considered as qualifying earnings for superannuation guarantee calculations.",
  ),
  AllowanceContributesToAnnualLeaveRate: field(
    Optional(Schema.Boolean),
    "Boolean to determine if the allowance earnings rate contributes towards annual leave rate.",
  ),
  AllowanceContributesToOvertimeRate: field(
    Optional(Schema.Boolean),
    "Boolean to determine if the allowance earnings rate contributes towards overtime allowance rate.",
  ),
  EarningsType: field(Optional(Schema.String), "Earnings Type."),
  EarningsRateID: field(Schema.String, "Xero identifier."),
  RateType: field(Optional(Schema.String), "Rate Type."),
  RatePerUnit: field(Optional(Schema.String), "Default rate per unit (optional)."),
  Multiplier: field(
    Optional(Schema.Finite),
    "This is the multiplier used to calculate the rate per unit, based on the employee’s ordinary earnings rate.",
  ),
  AccrueLeave: field(
    Optional(Schema.Boolean),
    "Indicates that this earnings rate should accrue leave.",
  ),
  Amount: field(Optional(Schema.Finite), "Optional Amount for FIXEDAMOUNT RateType EarningsRate."),
  EmploymentTerminationPaymentType: field(
    Optional(Schema.String),
    "Employment Termination Payment Type.",
  ),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
  CurrentRecord: field(Optional(Schema.Boolean), "Is the current record."),
  AllowanceType: field(Optional(Schema.String), "Allowance Type."),
  AllowanceCategory: field(Optional(Schema.String), "Allowance Category."),
};

export const AuEarningsRateSchema = Schema.Struct({
  ...AuEarningsRateFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "AU payroll earnings rates." })
  .pipe(Iceberg.identifier("EarningsRateID"));

export const AuDeductionTypeFields = {
  Name: field(Optional(Schema.String), "Name of the earnings rate (max length = 100)."),
  AccountCode: field(Optional(Schema.String), "See Accounts."),
  ReducesTax: field(
    Optional(Schema.Boolean),
    "Indicates that this is a pre-tax deduction that will reduce the amount of tax you withhold from an employee.",
  ),
  ReducesSuper: field(
    Optional(Schema.Boolean),
    "Most deductions don’t reduce your superannuation guarantee contribution liability, so typically you will not set any value for this.",
  ),
  IsExemptFromW1: field(
    Optional(Schema.Boolean),
    "Boolean to determine if the deduction type is reportable or exempt from W1.",
  ),
  DeductionTypeID: field(Schema.String, "Xero identifier."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
  DeductionCategory: field(Optional(Schema.String), "Deduction Category."),
  CurrentRecord: field(Optional(Schema.Boolean), "Is the current record."),
};

export const AuDeductionTypeSchema = Schema.Struct({
  ...AuDeductionTypeFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "AU payroll deduction types." })
  .pipe(Iceberg.identifier("DeductionTypeID"));

export const AuLeaveTypeFields = {
  Name: field(Optional(Schema.String), "Name of the earnings rate (max length = 100)."),
  TypeOfUnits: field(
    Optional(Schema.String),
    "The type of units by which leave entitlements are normally tracked.",
  ),
  LeaveTypeID: field(Schema.String, "Xero identifier."),
  NormalEntitlement: field(
    Optional(Schema.Finite),
    "The number of units the employee is entitled to each year.",
  ),
  LeaveLoadingRate: field(
    Optional(Schema.Finite),
    "Enter an amount here if your organisation pays an additional percentage on top of ordinary earnings when your employees take leave (typically 17.5%).",
  ),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
  IsPaidLeave: field(
    Optional(Schema.Boolean),
    "Set this to indicate that an employee will be paid when taking this type of leave.",
  ),
  ShowOnPayslip: field(
    Optional(Schema.Boolean),
    "Set this if you want a balance for this leave type to be shown on your employee’s payslips.",
  ),
  CurrentRecord: field(Optional(Schema.Boolean), "Is the current record."),
  LeaveCategoryCode: field(Optional(Schema.String), "Leave Category Code."),
  SGCExempt: field(
    Optional(Schema.Boolean),
    "Set this to indicate that the leave type is exempt from superannuation guarantee contribution.",
  ),
  IsQualifyingEarnings: field(
    Optional(Schema.Boolean),
    "Boolean to determine if the leave type is considered as qualifying earnings for superannuation guarantee calculations.",
  ),
};

export const AuLeaveTypeSchema = Schema.Struct({ ...AuLeaveTypeFields, readAt: snapshotReadAt })
  .annotate({ description: "AU payroll leave types." })
  .pipe(Iceberg.identifier("LeaveTypeID"));

export const AuReimbursementTypeFields = {
  Name: field(Optional(Schema.String), "Name of the earnings rate (max length = 100)."),
  AccountCode: field(Optional(Schema.String), "See Accounts."),
  ReimbursementTypeID: field(Schema.String, "Xero identifier."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
  CurrentRecord: field(Optional(Schema.Boolean), "Is the current record."),
};

export const AuReimbursementTypeSchema = Schema.Struct({
  ...AuReimbursementTypeFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "AU payroll reimbursement types." })
  .pipe(Iceberg.identifier("ReimbursementTypeID"));

export const AuPayrollCalendarFields = {
  Name: field(Optional(Schema.String), "Name of the Payroll Calendar."),
  CalendarType: field(Optional(Schema.String), "Calendar Type."),
  StartDate: field(Optional(DotNetDate), "The start date of the upcoming pay period."),
  PaymentDate: field(
    Optional(DotNetDate),
    "The date on which employees will be paid for the upcoming pay period (YYYY-MM-DD).",
  ),
  PayrollCalendarID: field(Schema.String, "Xero identifier."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
  ReferenceDate: field(Optional(DotNetDate), "Reference Date (YYYY-MM-DD)."),
};

export const AuPayrollCalendarSchema = Schema.Struct({ ...AuPayrollCalendarFields, readAt: readAt })
  .annotate({ description: "AU payroll calendars." })
  .pipe(Iceberg.identifier("PayrollCalendarID"));

export const AuPayRunFields = {
  PayrollCalendarID: field(Optional(Schema.String), "Xero identifier for pay run."),
  PayRunID: field(Schema.String, "Xero identifier for pay run."),
  PayRunPeriodStartDate: field(
    Optional(DotNetDate),
    "Period Start Date for the PayRun (YYYY-MM-DD).",
  ),
  PayRunPeriodEndDate: field(Optional(DotNetDate), "Period End Date for the PayRun (YYYY-MM-DD)."),
  PayRunStatus: field(Optional(Schema.String), "Pay Run Status."),
  PaymentDate: field(Optional(DotNetDate), "Payment Date for the PayRun (YYYY-MM-DD)."),
  PayslipMessage: field(Optional(Schema.String), "Payslip message for the PayRun."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
  Wages: field(Optional(Schema.Finite), "The total Wages for the Payrun."),
  Deductions: field(Optional(Schema.Finite), "The total Deductions for the Payrun."),
  Tax: field(Optional(Schema.Finite), "The total Tax for the Payrun."),
  Super: field(Optional(Schema.Finite), "The total Super for the Payrun."),
  Reimbursement: field(Optional(Schema.Finite), "The total Reimbursements for the Payrun."),
  NetPay: field(Optional(Schema.Finite), "The total NetPay for the Payrun."),
};

export const AuPayRunSchema = Schema.Struct({ ...AuPayRunFields, readAt: readAt })
  .annotate({ description: "AU pay runs. Payslips are in their own table." })
  .pipe(Iceberg.identifier("PayRunID"));

export const AuPayslipFields = {
  EmployeeID: field(Optional(Schema.String), "The Xero identifier for an employee."),
  PayslipID: field(Schema.String, "Xero identifier for the payslip."),
  FirstName: field(Optional(Schema.String), "First name of employee."),
  LastName: field(Optional(Schema.String), "Last name of employee."),
  Wages: field(Optional(Schema.Finite), "The Wages for the Payslip."),
  Deductions: field(Optional(Schema.Finite), "The Deductions for the Payslip."),
  Tax: field(Optional(Schema.Finite), "The Tax for the Payslip."),
  Super: field(Optional(Schema.Finite), "The Super for the Payslip."),
  Reimbursements: field(Optional(Schema.Finite), "The Reimbursements for the Payslip."),
  NetPay: field(Optional(Schema.Finite), "The NetPay for the Payslip."),
  EarningsLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          EarningsRateID: field(Optional(Schema.String), "Xero unique id for earnings rate."),
          CalculationType: field(Optional(Schema.String), "Calculation Type."),
          AnnualSalary: field(Optional(Schema.Finite), "Annual salary for earnings line."),
          NumberOfUnitsPerWeek: field(Optional(Schema.Finite), "Number of units for earning line."),
          RatePerUnit: field(Optional(Schema.Finite), "Rate per unit of the EarningsLine."),
          NormalNumberOfUnits: field(
            Optional(Schema.Finite),
            "Normal number of units for EarningsLine.",
          ),
          Amount: field(Optional(Schema.Finite), "Earnings rate amount."),
          NumberOfUnits: field(Optional(Schema.Finite), "Earnings rate number of units."),
          FixedAmount: field(Optional(Schema.Finite), "Earnings rate amount."),
        }),
      ),
    ),
    "Earnings Lines.",
  ),
  LeaveEarningsLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          EarningsRateID: field(Optional(Schema.String), "Xero identifier."),
          RatePerUnit: field(Optional(Schema.Finite), "Rate per unit of the EarningsLine."),
          NumberOfUnits: field(Optional(Schema.Finite), "Earnings rate number of units."),
          PayOutType: field(Optional(Schema.String), "Pay Out Type."),
        }),
      ),
    ),
    "Leave Earnings Lines.",
  ),
  TimesheetEarningsLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          EarningsRateID: field(Optional(Schema.String), "Xero unique id for earnings rate."),
          CalculationType: field(Optional(Schema.String), "Calculation Type."),
          AnnualSalary: field(Optional(Schema.Finite), "Annual salary for earnings line."),
          NumberOfUnitsPerWeek: field(Optional(Schema.Finite), "Number of units for earning line."),
          RatePerUnit: field(Optional(Schema.Finite), "Rate per unit of the EarningsLine."),
          NormalNumberOfUnits: field(
            Optional(Schema.Finite),
            "Normal number of units for EarningsLine.",
          ),
          Amount: field(Optional(Schema.Finite), "Earnings rate amount."),
          NumberOfUnits: field(Optional(Schema.Finite), "Earnings rate number of units."),
          FixedAmount: field(Optional(Schema.Finite), "Earnings rate amount."),
        }),
      ),
    ),
    "Timesheet Earnings Lines.",
  ),
  DeductionLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          DeductionTypeID: field(Optional(Schema.String), "Xero deduction type identifier."),
          CalculationType: field(Optional(Schema.String), "Calculation Type."),
          Amount: field(Optional(Schema.Finite), "Deduction type amount."),
          Percentage: field(Optional(Schema.Finite), "The Percentage of the Deduction."),
          NumberOfUnits: field(Optional(Schema.Finite), "Deduction number of units."),
        }),
      ),
    ),
    "Deduction Lines.",
  ),
  LeaveAccrualLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          LeaveTypeID: field(Optional(Schema.String), "Xero identifier for the Leave type."),
          NumberOfUnits: field(Optional(Schema.Finite), "Leave Accrual number of units."),
          AutoCalculate: field(Optional(Schema.Boolean), "If you want to auto calculate leave."),
        }),
      ),
    ),
    "Leave Accrual Lines.",
  ),
  ReimbursementLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          ReimbursementTypeID: field(
            Optional(Schema.String),
            "Xero reimbursement type identifier.",
          ),
          Amount: field(Optional(Schema.Finite), "Reimbursement type amount."),
          Description: field(
            Optional(Schema.String),
            "Reimbursement lines description (max length 50).",
          ),
          ExpenseAccount: field(Optional(Schema.String), "Reimbursement expense account."),
        }),
      ),
    ),
    "Reimbursement Lines.",
  ),
  SuperannuationLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          SuperMembershipID: field(
            Optional(Schema.String),
            "Xero identifier for payroll super fund membership ID.",
          ),
          ContributionType: field(Optional(Schema.String), "Contribution Type."),
          CalculationType: field(Optional(Schema.String), "Calculation Type."),
          MinimumMonthlyEarnings: field(
            Optional(Schema.Finite),
            "Superannuation minimum monthly earnings.",
          ),
          ExpenseAccountCode: field(
            Optional(Schema.String),
            "Superannuation expense account code.",
          ),
          LiabilityAccountCode: field(
            Optional(Schema.String),
            "Superannuation liability account code.",
          ),
          PaymentDateForThisPeriod: field(
            Optional(DotNetDate),
            "Superannuation payment date for the current period (YYYY-MM-DD).",
          ),
          Percentage: field(Optional(Schema.Finite), "Superannuation percentage."),
          Amount: field(Optional(Schema.Finite), "Superannuation amount."),
        }),
      ),
    ),
    "Superannuation Lines.",
  ),
  TaxLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          PayslipTaxLineID: field(
            Optional(Schema.String),
            "Xero identifier for payslip tax line ID.",
          ),
          Amount: field(Optional(Schema.Finite), "The tax line amount."),
          TaxTypeName: field(Optional(Schema.String), "Name of the tax type."),
          Description: field(Optional(Schema.String), "Description of the tax line."),
          ManualTaxType: field(Optional(Schema.String), "Manual Tax Type."),
          LiabilityAccount: field(Optional(Schema.String), "The tax line liability account code."),
        }),
      ),
    ),
    "Tax Lines.",
  ),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
};

export const AuPayslipSchema = Schema.Struct({
  PayRunID: field(Schema.String, "Pay run ID, in the pay runs table."),
  ...AuPayslipFields,
  readAt: readAt,
})
  .annotate({ description: "AU payslips, with their lines." })
  .pipe(Iceberg.identifier("PayslipID"));

export const AuSuperFundFields = {
  SuperFundID: field(Schema.String, "Xero identifier for a super fund."),
  Type: field(Optional(Schema.String), "Type."),
  Name: field(Optional(Schema.String), "Name of the super fund."),
  ABN: field(Optional(Schema.String), "ABN of the self managed super fund."),
  ElectronicServiceAddress: field(
    Optional(Schema.String),
    "The electronic service address for the self managed super fund.",
  ),
  EmployerNumber: field(
    Optional(Schema.String),
    "Some funds assign a unique number to each employer.",
  ),
  SPIN: field(Optional(Schema.String), "The SPIN of the Regulated SuperFund."),
  USI: field(Optional(Schema.String), "The USI of the Regulated SuperFund."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
};

export const AuSuperFundSchema = Schema.Struct({ ...AuSuperFundFields, readAt: readAt })
  .annotate({ description: "AU super funds. Self-managed fund bank details are left out." })
  .pipe(Iceberg.identifier("SuperFundID"));

export const AuTimesheetFields = {
  EmployeeID: field(Optional(Schema.String), "The Xero identifier for an employee."),
  StartDate: field(Optional(DotNetDate), "Period start date (YYYY-MM-DD)."),
  EndDate: field(Optional(DotNetDate), "Period end date (YYYY-MM-DD)."),
  Status: field(Optional(Schema.String), "Status."),
  Hours: field(Optional(Schema.Finite), "Timesheet total hours."),
  TimesheetID: field(Schema.String, "The Xero identifier for a Payroll Timesheet."),
  TimesheetLines: field(Optional(Json), "Timesheet Lines."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Last modified timestamp."),
};

export const AuTimesheetSchema = Schema.Struct({ ...AuTimesheetFields, readAt: readAt })
  .annotate({ description: "AU payroll timesheets." })
  .pipe(Iceberg.identifier("TimesheetID"));

export const AuSettingsFields = {
  Accounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          AccountID: field(Optional(Schema.String), "Xero identifier for accounts."),
          Type: field(Optional(Schema.String), "Type."),
          Code: field(Optional(Schema.String), "Customer defined account code."),
          Name: field(Optional(Schema.String), "Name of account."),
        }),
      ),
    ),
    "Payroll Account details for SuperExpense, SuperLiabilty, WagesExpense, PAYGLiability & WagesPayable.",
  ),
  TrackingCategories: field(
    Optional(
      Schema.Struct({
        EmployeeGroups: field(
          Optional(
            Schema.Struct({
              TrackingCategoryID: field(
                Optional(Schema.String),
                "The identifier for the tracking category.",
              ),
              TrackingCategoryName: field(
                Optional(Schema.String),
                "Name of the tracking category.",
              ),
            }),
          ),
          "The tracking category used for employees.",
        ),
        TimesheetCategories: field(
          Optional(
            Schema.Struct({
              TrackingCategoryID: field(
                Optional(Schema.String),
                "The identifier for the tracking category.",
              ),
              TrackingCategoryName: field(
                Optional(Schema.String),
                "Name of the tracking category.",
              ),
            }),
          ),
          "The tracking category used for timesheets.",
        ),
      }),
    ),
    "Tracking categories for Employees and Timesheets.",
  ),
  DaysInPayrollYear: field(
    Optional(Schema.FiniteFromString),
    "Number of days in the Payroll year.",
  ),
  EmployeesAreSTP2: field(
    Optional(Schema.Boolean),
    "Indicates if the organisation has been enabled for STP Phase 2 editing of employees.",
  ),
};

export const AuSettingsSchema = Schema.Struct({
  id: field(Schema.String, "Always `settings`. The table has one row."),
  ...AuSettingsFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "AU payroll settings: accounts and tracking categories." })
  .pipe(Iceberg.identifier("id"));
