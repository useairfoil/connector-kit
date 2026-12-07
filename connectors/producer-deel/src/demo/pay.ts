import type { Demo } from "@useairfoil/connector-kit";

import type { Worker } from "./worker";

import {
  adjustmentCategories,
  clock,
  day,
  managerEmail,
  managers,
  payrollCycleId,
  payrollMonths,
  type Rows,
} from "./shared";

const money = (amount: number) => amount.toFixed(2);

/** Invoices, payments and payroll for each month the worker was paid. */
export const payRows = (worker: Worker, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const { daysAgo, monthStart } = clock(context);
  const readAt = now;
  const manager = {
    id: managers[worker.manager][0],
    full_name: `${managers[worker.manager][1]} ${managers[worker.manager][2]}`,
  };
  const contract = { id: worker.contractId, type: worker.type, title: worker.jobTitle };
  // Months paid, newest first. The current month is not paid yet.
  const months = Array.from({ length: worker.months }, (_, month) => month + 1);
  const contractor = worker.kind === "contractor";
  const hourly = worker.type === "pay_as_you_go_time_based";
  const hours = months.map(() => faker.number.int({ min: 60, max: 170 }));
  const monthly = (month: number) => (hourly ? hours[month - 1] * worker.rate : worker.rate);

  const invoices =
    worker.kind === "global_payroll"
      ? []
      : months.map((month) => {
          const issued = monthStart(month - 1);
          const amount = monthly(month);
          const fee = contractor ? 49 : 599;
          return {
            id: faker.string.uuid(),
            label: `INV-${worker.contractId.toUpperCase()}-${day(issued).slice(0, 7)}`,
            amount: money(amount),
            deel_fee: money(fee),
            total: money(amount + fee),
            status: "paid",
            vat_id: "",
            vat_total: "0.00",
            vat_percentage: "0",
            currency: worker.currency,
            issued_at: issued,
            created_at: issued,
            due_date: new Date(issued.getTime() + 7 * 86_400_000),
            paid_at: new Date(issued.getTime() + 5 * 86_400_000),
            is_overdue: false,
            contract_id: worker.contractId,
            readTime: readAt,
          };
        });
  const payments = invoices.map((invoice) => ({
    id: faker.string.uuid(),
    label: invoice.label.replace("INV-", "PAY-"),
    total: invoice.total,
    total_due: "0.00",
    status: "paid",
    paid_at: invoice.paid_at,
    created_at: invoice.created_at,
    payment_currency: invoice.currency,
    payment_method: { type: "bank_transfer" },
    readTime: readAt,
  }));

  return {
    timesheets: hourly
      ? Array.from({ length: worker.end ? 0 : 4 }, (_, week) => {
          const submitted = daysAgo(week * 7 + 2);
          const quantity = faker.number.int({ min: 24, max: 40 });
          return {
            id: faker.string.uuid(),
            type: "work",
            scale: "hourly",
            status: week === 0 ? "pending" : "approved",
            contract,
            quantity,
            worksheet: { days: 0, hours: quantity, weeks: 0, minutes: 0 },
            attachment: null,
            description: faker.helpers.arrayElement([
              "Feature work and code review",
              "Bug fixes and on-call",
              "Design reviews and prototypes",
            ]),
            reported_by: { id: worker.personId, full_name: worker.fullName },
            reviewed_by:
              week === 0
                ? null
                : {
                    id: manager.id,
                    full_name: manager.full_name,
                    remarks: "",
                    reviewed_at: daysAgo(week * 7),
                  },
            total_amount: money(quantity * worker.rate),
            currency_code: worker.currency,
            created_at: submitted,
            date_submitted: submitted,
            readTime: readAt,
          };
        })
      : [],
    invoices,
    invoice_adjustments:
      contractor && worker.months > 0 && faker.datatype.boolean({ probability: 0.3 })
        ? [
            {
              id: faker.string.uuid(),
              type: "expense",
              status: "approved",
              contract,
              quantity: 1,
              worksheet: { days: 0, hours: 0, weeks: 0, minutes: 0 },
              attachment: { key: `receipts/${worker.contractId}.pdf`, filename: "receipt.pdf" },
              description: faker.helpers.arrayElement([
                "Coworking space",
                "Conference ticket",
                "Laptop stand",
              ]),
              reported_by: { id: worker.personId, full_name: worker.fullName },
              reviewed_by: {
                id: manager.id,
                full_name: manager.full_name,
                remarks: "",
                reviewed_at: daysAgo(12).toISOString(),
              },
              total_amount: money(faker.number.int({ min: 40, max: 400 })),
              currency_code: worker.currency,
              payment_cycle: { start_date: monthStart(0), end_date: now },
              created_at: daysAgo(14),
              date_submitted: daysAgo(14),
              readTime: readAt,
            },
          ]
        : [],
    payments,
    payment_breakdowns: payments.map((payment, index) => ({
      key: `${payment.id}:${worker.contractId}:${invoices[index].id}`,
      payment_id: payment.id,
      contract_id: worker.contractId,
      invoice_id: invoices[index].id,
      contract_type: worker.type,
      contract_country: worker.country,
      contractor_email: worker.email,
      contractor_employee_name: worker.fullName,
      date: payment.paid_at,
      payment_date: payment.paid_at,
      currency: worker.currency,
      payment_currency: worker.currency,
      work: invoices[index].amount,
      processing_fee: invoices[index].deel_fee,
      total: invoices[index].total,
      total_payment_currency: invoices[index].total,
      approvers: managerEmail(worker.manager),
      readAt,
    })),
    contract_payment_cycles: contractor
      ? months.map((month) => ({
          key: `${worker.contractId}:${day(monthStart(month))}`,
          contract_id: worker.contractId,
          id: day(monthStart(month)),
          status: "paid",
          due_date: new Date(monthStart(month - 1).getTime() + 7 * 86_400_000),
          readAt,
        }))
      : [],
    contract_amendments:
      contractor && worker.months >= 4 && faker.datatype.boolean({ probability: 0.3 })
        ? [
            {
              contract_id: worker.contractId,
              id: faker.string.uuid(),
              rate: Math.round(worker.rate * 1.1),
              scale: hourly ? "hourly" : "monthly",
              status: "active",
              sign_status: "signed",
              contract_type: worker.type,
              currency_code: worker.currency,
              effective_date: day(monthStart(2)),
              created_at: daysAgo(75),
              updated_at: daysAgo(70),
              readAt,
            },
          ]
        : [],
    eor_contract_amendments:
      worker.kind === "eor" && worker.months >= 4 && faker.datatype.boolean({ probability: 0.3 })
        ? [
            {
              contract_id: worker.contractId,
              id: faker.string.uuid(),
              type: "SALARY",
              salary: money(worker.rate * 12 * 1.08),
              currency: worker.currency,
              job_title: worker.jobTitle,
              effective_date: monthStart(1),
              created_at: daysAgo(50),
              updated_at: daysAgo(40),
              employment_type: "Full-time",
              readAt,
            },
          ]
        : [],
    contract_adjustments:
      worker.kind !== "contractor" &&
      worker.months > 0 &&
      faker.datatype.boolean({ probability: 0.3 })
        ? [
            {
              id: faker.string.uuid(),
              contract_id: worker.contractId,
              adjustment_category_id: adjustmentCategories[0][0],
              title: "Quarterly bonus",
              amount: money(faker.number.int({ min: 5, max: 20 }) * 100),
              status: "approved",
              description: "Bonus for hitting the quarter's goals.",
              date_of_adjustment: monthStart(1),
              created_at: monthStart(1),
              updated_at: monthStart(1),
              readAt,
            },
          ]
        : [],
    contract_milestones:
      worker.type === "milestones"
        ? ["Discovery", "First release", "Handover"].map((title, milestone) => ({
            contract_id: worker.contractId,
            id: `${worker.contractId}-m${milestone + 1}`,
            title,
            amount: money(worker.rate),
            status: milestone < worker.months ? "approved" : "pending",
            description: `${title} for the ${worker.departmentName.toLowerCase()} project.`,
            created_at: worker.start.toISOString(),
            approval_requested: milestone < worker.months,
            reported_by: { id: worker.personId, full_name: worker.fullName },
            reviewed_by: { id: manager.id, full_name: manager.full_name },
            readAt,
          }))
        : [],
    contract_off_cycle_payments:
      contractor && worker.months > 0 && faker.datatype.boolean({ probability: 0.05 })
        ? [
            {
              contract_id: worker.contractId,
              id: faker.string.uuid(),
              amount: money(500),
              status: "paid",
              description: "Referral bonus",
              reported_by: { id: manager.id, full_name: manager.full_name },
              currency_code: worker.currency,
              created_at: daysAgo(20),
              date_submitted: daysAgo(20),
              payment_due_date: day(daysAgo(10)),
              readAt,
            },
          ]
        : [],
    contract_tasks:
      worker.type === "payg_tasks"
        ? Array.from({ length: 3 }, (_, task) => ({
            contract_id: worker.contractId,
            id: faker.string.uuid(),
            amount: money(faker.number.int({ min: 2, max: 8 }) * 100),
            status: task === 0 ? "pending" : "approved",
            description: faker.helpers.arrayElement([
              "Blog post",
              "Landing page copy",
              "Case study",
              "Translation",
            ]),
            date_submitted: day(daysAgo(task * 9 + 3)),
            readAt,
          }))
        : [],
    gp_payslips:
      worker.kind === "global_payroll"
        ? months.map((month) => ({
            worker_id: worker.personId,
            id: faker.string.uuid(),
            from: day(monthStart(month)),
            to: day(new Date(monthStart(month - 1).getTime() - 86_400_000)),
            status: "PUBLISHED",
            readAt,
          }))
        : [],
    payroll_gross_to_net:
      worker.kind === "global_payroll"
        ? months
            .filter((month) => month < payrollMonths)
            .map((month) => {
              const gross = worker.rate;
              const tax = Math.round(gross * 0.24);
              const social = Math.round(gross * 0.09);
              const cycle = payrollCycleId(worker.entity, month);
              return {
                key: `${cycle}:${worker.contractId}`,
                cycle_id: cycle,
                contract_oid: worker.contractId,
                currency: worker.currency,
                items: [
                  { label: "Base salary", value: gross, category: "EARNINGS" },
                  { label: "Income tax", value: -tax, category: "DEDUCTIONS" },
                  { label: "Social security", value: -social, category: "DEDUCTIONS" },
                  { label: "Net pay", value: gross - tax - social, category: "NET_PAY" },
                ],
                readAt,
              };
            })
        : [],
  };
};
