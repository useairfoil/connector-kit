import type { Demo } from "@useairfoil/connector-kit";

import { accountId, accountName, clock, id, kinds, round } from "./shared";

// [first name, last name, job, annual salary or null for hourly, hourly rate]
const employees = [
  ["Isla", "Turner", "Creative director", 58_000, 0],
  ["Harvey", "Clarke", "Senior designer", 42_000, 0],
  ["Freya", "Wood", "Designer", 31_500, 0],
  ["Arjun", "Mehta", "Developer", 45_000, 0],
  ["Lily", "Evans", "Studio assistant", null, 12.6],
] as const;

const payroll = (n: number) => id(kinds.payroll, n);
const employeeId = (index: number) => payroll(100 + index);
const calendarId = payroll(1);
const salaryRate = payroll(10);
const hourlyRate = payroll(11);
const overtimeRate = payroll(12);
const annualLeave = payroll(20);
const sickLeave = payroll(21);
const months = 12;

/**
 * UK payroll for the demo business: five employees paid monthly for a year,
 * with their payslips, tax, leave and pay templates. The org is in the UK, so
 * the AU and NZ payroll tables stay empty, as they would in a real sync.
 */
export const payrollRows = (context: Demo.DemoContext) => {
  const { faker, now } = context;
  const { daysAgo, hoursFrom, monthStart, monthEnd } = clock(context);
  const readAt = now;
  const hoursOf = (index: number, month: number) =>
    employees[index][3] === null ? 60 + ((index + month) % 5) * 8 : 0;
  const grossOf = (index: number, month: number) => {
    const [, , , salary, rate] = employees[index];
    return round(salary === null ? rate * hoursOf(index, month) : salary / 12);
  };

  return {
    payroll_uk_settings: [
      {
        id: "settings",
        accounts: (["090", "477", "814", "825"] as const).map((code) => ({
          accountID: accountId(code),
          type: {
            "090": "BANK",
            "477": "WAGESEXPENSE",
            "814": "WAGESPAYABLE",
            "825": "PAYELIABILITY",
          }[code],
          code,
          name: accountName(code),
        })),
        readAt,
      },
    ],
    payroll_uk_pay_run_calendars: [
      {
        payrollCalendarID: calendarId,
        name: "Monthly",
        calendarType: "Monthly",
        periodStartDate: monthStart(0),
        periodEndDate: monthEnd(0),
        paymentDate: monthEnd(0),
        updatedDateUTC: daysAgo(700),
        readAt,
      },
    ],
    payroll_uk_earnings_rates: [
      [salaryRate, "Regular salary", "RegularEarnings", "Salary", "Hours"],
      [hourlyRate, "Hourly pay", "RegularEarnings", "RatePerUnit", "Hours"],
      [overtimeRate, "Overtime", "OvertimeEarnings", "MultipleOfOrdinaryEarningsRate", "Hours"],
    ].map(([earningsRateID, name, earningsType, rateType, typeOfUnits]) => ({
      earningsRateID,
      name,
      earningsType,
      rateType,
      typeOfUnits,
      currentRecord: true,
      expenseAccountID: accountId("477"),
      ...(rateType === "MultipleOfOrdinaryEarningsRate"
        ? { multipleOfOrdinaryEarningsRate: 1.5 }
        : {}),
      readAt,
    })),
    payroll_uk_deductions: [
      {
        deductionId: payroll(30),
        deductionName: "Cycle to work scheme",
        deductionCategory: "SalarySacrifice",
        liabilityAccountId: accountId("814"),
        currentRecord: true,
        standardAmount: 50,
        calculationType: "FixedAmount",
        subjectToNIC: true,
        subjectToTax: true,
        readAt,
      },
    ],
    payroll_uk_benefits: [
      {
        id: payroll(31),
        name: "Workplace pension",
        category: "StakeholderPension",
        liabilityAccountId: accountId("814"),
        expenseAccountId: accountId("477"),
        percentage: 3,
        calculationType: "PercentageOfGross",
        currentRecord: true,
        subjectToNIC: false,
        subjectToPension: false,
        subjectToTax: false,
        isCalculatingOnQualifyingEarnings: true,
        showBalanceToEmployee: true,
        readAt,
      },
    ],
    payroll_uk_earnings_orders: [
      {
        id: payroll(32),
        name: "Attachment of earnings order",
        statutoryDeductionCategory: "AttachmentOfEarningsOrder",
        liabilityAccountId: accountId("814"),
        currentRecord: true,
        readAt,
      },
    ],
    payroll_uk_leave_types: [
      [annualLeave, "Holiday", true, false],
      [sickLeave, "Statutory Sick Leave", true, true],
    ].map(([leaveTypeID, name, isPaidLeave, isStatutoryLeave]) => ({
      leaveTypeID: String(leaveTypeID),
      name: String(name),
      isPaidLeave: Boolean(isPaidLeave),
      showOnPayslip: true,
      isActive: true,
      isStatutoryLeave: Boolean(isStatutoryLeave),
      updatedDateUTC: daysAgo(700),
      readAt,
    })),
    payroll_uk_reimbursements: [
      {
        reimbursementID: payroll(40),
        name: "Travel costs",
        accountID: accountId("429"),
        currentRecord: true,
        readAt,
      },
    ],
    payroll_uk_employees: employees.map(([first, last], index) => ({
      employeeID: employeeId(index),
      title: index % 2 === 0 ? "Ms" : "Mr",
      firstName: first,
      lastName: last,
      dateOfBirth: daysAgo(9_000 + index * 1_100),
      address: {
        addressLine1: faker.location.streetAddress(),
        city: "Leeds",
        postCode: `LS${index + 2} ${index + 3}AB`,
        countryName: "United Kingdom",
      },
      email: `${first.toLowerCase()}@northwindstudio.example`,
      gender: index % 2 === 0 ? "F" : "M",
      phoneNumber: `07700 900${String(100 + index)}`,
      startDate: daysAgo(400 + index * 200),
      payrollCalendarID: calendarId,
      niCategory: "A",
      isOffPayrollWorker: false,
      updatedDateUTC: daysAgo(30 + index),
      createdDateUTC: daysAgo(400 + index * 200),
      readAt,
    })),
    payroll_uk_employee_tax: employees.map((_, index) => ({
      employeeID: employeeId(index),
      starterType: "New Employee with P45",
      taxCode: "1257L",
      w1M1: false,
      studentLoanDeduction: index === 2 ? "Plan 2" : undefined,
      hasPostGraduateLoans: false,
      isDirector: index === 0,
      nicCalculationMethod: index === 0 ? "Director" : "Standard",
      readAt,
    })),
    payroll_uk_salary_and_wages: employees.map(([, , , salary, rate], index) => ({
      salaryAndWagesID: payroll(200 + index),
      employeeID: employeeId(index),
      earningsRateID: salary === null ? hourlyRate : salaryRate,
      numberOfUnitsPerWeek: salary === null ? 16 : 37.5,
      ratePerUnit: salary === null ? rate : undefined,
      annualSalary: salary ?? undefined,
      effectiveFrom: daysAgo(400 + index * 200),
      status: "Active",
      paymentType: salary === null ? "Hourly" : "Salary",
      readAt,
    })),
    payroll_uk_employee_pay_templates: employees.map(([, , , salary, rate], index) => ({
      employeeID: employeeId(index),
      earningTemplates: JSON.stringify([
        {
          payTemplateEarningID: payroll(250 + index),
          earningsRateID: salary === null ? hourlyRate : salaryRate,
          name: salary === null ? "Hourly pay" : "Regular salary",
          ratePerUnit: salary === null ? rate : undefined,
          fixedAmount: salary === null ? undefined : round(salary / 12),
        },
      ]),
      readAt,
    })),
    payroll_uk_employee_leave_types: employees.map((_, index) => ({
      id: `${employeeId(index)}|${annualLeave}`,
      employeeID: employeeId(index),
      leaveTypeID: annualLeave,
      scheduleOfAccrual: "BeginningOfCalendarYear",
      hoursAccruedAnnually: 210,
      openingBalance: 0,
      readAt,
    })),
    payroll_uk_employee_leave_balances: employees.map((_, index) => ({
      id: `${employeeId(index)}|${annualLeave}`,
      employeeID: employeeId(index),
      name: "Holiday",
      leaveTypeID: annualLeave,
      balance: 210 - 7.5 * faker.number.int({ min: 2, max: 18 }),
      typeOfUnits: "Hours",
      readAt,
    })),
    payroll_uk_employee_leave: employees.slice(0, 4).map((_, index) => {
      const start = daysAgo(20 + index * 45);
      const end = daysAgo(16 + index * 45);
      return {
        leaveID: payroll(300 + index),
        employeeID: employeeId(index),
        leaveTypeID: index === 3 ? sickLeave : annualLeave,
        description: index === 3 ? "Flu" : "Holiday",
        startDate: start,
        endDate: end,
        periods: [
          {
            periodStartDate: start,
            periodEndDate: end,
            numberOfUnits: 37.5,
            periodStatus: "Approved",
          },
        ],
        updatedDateUTC: daysAgo(25 + index * 45),
        readAt,
      };
    }),
    payroll_uk_statutory_leaves: [
      {
        statutoryLeaveID: payroll(350),
        employeeID: employeeId(3),
        type: "Sick",
        startDate: daysAgo(151),
        endDate: daysAgo(147),
        isEntitled: true,
        status: "Completed",
        readAt,
      },
    ],
    payroll_uk_timesheets: Array.from({ length: months }, (_, month) => ({
      timesheetID: payroll(400 + month),
      payrollCalendarID: calendarId,
      employeeID: employeeId(4),
      startDate: monthStart(month),
      endDate: monthEnd(month),
      status: month === 0 ? "Draft" : "Approved",
      totalHours: hoursOf(4, month),
      timesheetLines: JSON.stringify([
        {
          timesheetLineID: payroll(450 + month),
          date: monthStart(month),
          earningsRateID: hourlyRate,
          numberOfUnits: hoursOf(4, month),
        },
      ]),
      updatedDateUTC: hoursFrom(monthEnd(month), 9),
      readAt,
    })),
    // Last month and the eleven before it are paid. This month is still open.
    payroll_uk_pay_runs: Array.from({ length: months }, (_, back) => {
      const month = back + 1;
      const totalPay = round(employees.reduce((sum, _, index) => sum + grossOf(index, month), 0));
      return {
        payRunID: payroll(500 + month),
        payrollCalendarID: calendarId,
        periodStartDate: monthStart(month),
        periodEndDate: monthEnd(month),
        paymentDate: monthEnd(month),
        totalCost: round(totalPay * 1.16),
        totalPay: round(totalPay * 0.76),
        payRunStatus: "Posted",
        payRunType: "Scheduled",
        calendarType: "Monthly",
        postedDateTime: hoursFrom(monthEnd(month), -24),
        readAt,
      };
    }),
    payroll_uk_payslips: Array.from({ length: months }, (_, back) =>
      employees.map(([first, last, , salary], index) => {
        const month = back + 1;
        const gross = grossOf(index, month);
        const tax = round(Math.max(0, gross - 1_047.5) * 0.2);
        const nic = round(Math.max(0, gross - 1_048) * 0.08);
        const pension = round(gross * 0.05);
        return {
          paySlipID: payroll(1_000 + month * 10 + index),
          employeeID: employeeId(index),
          payRunID: payroll(500 + month),
          lastEdited: hoursFrom(monthEnd(month), -30),
          firstName: first,
          lastName: last,
          totalEarnings: gross,
          grossEarnings: gross,
          totalPay: round(gross - tax - nic - pension),
          totalEmployerTaxes: round(Math.max(0, gross - 758) * 0.15),
          totalEmployeeTaxes: round(tax + nic),
          totalDeductions: pension,
          totalReimbursements: 0,
          totalBenefits: round(gross * 0.03),
          paymentMethod: "Electronically",
          earningsLines: JSON.stringify([
            {
              earningsLineID: payroll(5_000 + month * 10 + index),
              earningsRateID: salary === null ? hourlyRate : salaryRate,
              displayName: salary === null ? "Hourly pay" : "Regular salary",
              numberOfUnits: salary === null ? hoursOf(index, month) : undefined,
              amount: gross,
              isLinkedToTimesheet: salary === null,
            },
          ]),
          readAt,
        };
      }),
    ).flat(),
  };
};
