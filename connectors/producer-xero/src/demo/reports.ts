import type { Demo } from "@useairfoil/connector-kit";

import {
  type AccountCode,
  accountId,
  accountName,
  clock,
  customers,
  day,
  id,
  kinds,
  months,
  other,
  profitAndLoss,
  round,
} from "./shared";

export const reportRows = (context: Demo.DemoContext) => {
  const { faker, now } = context;
  const { monthStart, monthEnd } = clock(context);
  const readAt = now;
  const cell = (
    report: string,
    period: number,
    row: number,
    section: string,
    label: string,
    amount: number,
    code?: AccountCode,
  ) => {
    const start = monthStart(period);
    const end = monthEnd(period);
    return {
      id: [report, "accrual", "", day(end), `${row}`, 1].join("|"),
      rowPath: `${row}`,
      section,
      rowType: "Row",
      rowLabel: label,
      columnIndex: 1,
      column: end.toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      }),
      value: amount.toFixed(2),
      amount,
      ...(code === undefined ? {} : { accountID: accountId(code) }),
      report,
      basis: "accrual",
      periodStart: start,
      periodEnd: end,
      readAt,
    };
  };

  return {
    report_cells: Array.from({ length: months }, (_, back) => [
      ...profitAndLoss.map(([section, code, base], row) =>
        cell(
          "ProfitAndLoss",
          back,
          row,
          section,
          accountName(code),
          round(base * faker.number.float({ min: 0.85, max: 1.15 })),
          code,
        ),
      ),
      cell("BalanceSheet", back, 0, "Bank", accountName("090"), 41_200 + back * -950, "090"),
      cell("BalanceSheet", back, 1, "Current Assets", accountName("610"), 12_800, "610"),
      cell("BalanceSheet", back, 2, "Current Liabilities", accountName("820"), 6_400, "820"),
    ]).flat(),
    aged_report_cells: customers.flatMap((contact) =>
      ["Current", "< 1 Month", "1 Month"].map((column, columnIndex) => ({
        id: ["AgedReceivablesByContact", id(kinds.contact, contact), "1.0", columnIndex + 1].join(
          "|",
        ),
        rowPath: "1.0",
        section: "",
        rowType: "SummaryRow",
        rowLabel: "Total",
        columnIndex: columnIndex + 1,
        column,
        value: (columnIndex === 0 ? 540 : columnIndex === 1 ? 180 : 0).toFixed(2),
        amount: columnIndex === 0 ? 540 : columnIndex === 1 ? 180 : 0,
        report: "AgedReceivablesByContact",
        contactID: id(kinds.contact, contact),
        readAt,
      })),
    ),
    tax_reports: [
      ["VAT due on sales", 11_040],
      ["VAT reclaimed on purchases", 1_820],
      ["Net VAT to pay", 9_220],
      ["Total sales excluding VAT", 55_200],
      ["Total purchases excluding VAT", 9_100],
    ].map(([label, amount], row) => ({
      id: [other(99), `${row}`, 1].join("|"),
      rowPath: `${row}`,
      section: "VAT Return",
      rowType: "Row",
      rowLabel: String(label),
      columnIndex: 1,
      column: "Amount",
      value: Number(amount).toFixed(2),
      amount: Number(amount),
      reportID: other(99),
      reportName: "VAT Return",
      reportType: "GSTRETURN",
      reportDate: day(monthEnd(1)),
      readAt,
    })),
  };
};
