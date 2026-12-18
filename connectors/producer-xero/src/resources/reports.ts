import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { Array, DateTime, Effect, Schema } from "effect";

import { allPages, list, type Params, type XeroClientService } from "../client/client";
import { ContactFields } from "../schemas/contacts";
import {
  AgedReportCellSchema,
  ReportApiSchema,
  ReportCellSchema,
  type ReportRow,
  TaxReportCellSchema,
  TenNinetyNineFields,
  TenNinetyNineSchema,
} from "../schemas/reports";
import { TrackingCategoryFields } from "../schemas/settings";
import { daily, snapshot } from "./shared";

const reportsPath = "/api.xro/2.0/Reports";
const backfillMonths = 24;
// Back-dated entries change past months, so a year and a month are read again.
const changedMonths = 13;

const contactsPageSize = 1000;

const isNumber = /^-?\d+(\.\d+)?$/;

/** One entry per cell, with its row and column. */
const cells = (rows: ReadonlyArray<ReportRow>) => {
  const header = rows.find((row) => row.RowType === "Header")?.Cells ?? [];
  const walk = (
    rows: ReadonlyArray<ReportRow>,
    section: string,
    path: string,
  ): ReadonlyArray<ReturnType<typeof cell>> =>
    rows.flatMap((row, index) => {
      const rowPath = path === "" ? `${index}` : `${path}.${index}`;
      if (row.RowType === "Header") return [];
      const own = (row.Cells ?? []).map((value, columnIndex) =>
        cell(row, rowPath, section, value, columnIndex),
      );
      return [...own, ...walk(row.Rows ?? [], row.Title ?? section, rowPath)];
    });
  const cell = (
    row: ReportRow,
    rowPath: string,
    section: string,
    { Value, Attributes }: NonNullable<ReportRow["Cells"]>[number],
    columnIndex: number,
  ) => {
    const value = Value ?? "";
    const attribute = (id: string) => Attributes?.find((item) => item.Id === id)?.Value;
    return {
      rowPath,
      section,
      rowType: row.RowType,
      rowLabel: row.Cells?.[0]?.Value ?? "",
      columnIndex,
      column: header[columnIndex]?.Value ?? "",
      value,
      amount: isNumber.test(value) ? Number(value) : undefined,
      accountID: attribute("account"),
      invoiceID: attribute("invoiceID"),
    };
  };
  return walk(rows, "", "");
};

const readReport = (client: XeroClientService, path: string, params?: Params) =>
  list(client, "Reports", ReportApiSchema, path, { params }).pipe(
    Effect.map((reports) => reports.flatMap((report) => cells(report.Rows ?? []))),
  );

const day = (date: Date) => date.toISOString().slice(0, 10);

/** First and last day of the month `back` months before `now`, in UTC. */
const month = (now: Date, back: number) => ({
  start: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back, 1)),
  end: new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - back + 1, 0)),
});

type ReportRun = {
  readonly report: string;
  readonly basis: string;
  readonly trackingCategoryID?: string;
  readonly params: Params;
};

export const makeReportCells = (client: XeroClientService) => {
  const trackingCategories = list(
    client,
    "TrackingCategories",
    Schema.Struct(TrackingCategoryFields),
    "/api.xro/2.0/TrackingCategories",
  );

  const readMonth = (
    tracking: ReadonlyArray<{ readonly TrackingCategoryID: string }>,
    back: number,
  ) =>
    Effect.gen(function* () {
      const now = yield* DateTime.nowAsDate;
      const { start, end } = month(now, back);
      const range = { fromDate: day(start), toDate: day(end) };
      const asAt = { date: day(end) };
      const runs: ReadonlyArray<ReportRun> = [
        { report: "ProfitAndLoss", basis: "accrual", params: range },
        { report: "ProfitAndLoss", basis: "cash", params: { ...range, paymentsOnly: true } },
        ...tracking.map((category) => ({
          report: "ProfitAndLoss",
          basis: "accrual",
          trackingCategoryID: category.TrackingCategoryID,
          params: { ...range, trackingCategoryID: category.TrackingCategoryID },
        })),
        { report: "BalanceSheet", basis: "accrual", params: asAt },
        { report: "BalanceSheet", basis: "cash", params: { ...asAt, paymentsOnly: true } },
        { report: "TrialBalance", basis: "accrual", params: asAt },
        { report: "TrialBalance", basis: "cash", params: { ...asAt, paymentsOnly: true } },
        { report: "BankSummary", basis: "accrual", params: range },
        {
          report: "BudgetSummary",
          basis: "accrual",
          params: { ...asAt, periods: 1, timeframe: 1 },
        },
        { report: "ExecutiveSummary", basis: "accrual", params: asAt },
      ];
      const rows = yield* Effect.forEach(runs, ({ params, ...run }) =>
        readReport(client, `${reportsPath}/${run.report}`, params).pipe(
          Effect.map(
            Array.map((cell) => ({
              ...cell,
              ...run,
              id: [
                run.report,
                run.basis,
                run.trackingCategoryID ?? "",
                day(end),
                cell.rowPath,
                cell.columnIndex,
              ].join("|"),
              periodStart: start,
              periodEnd: end,
              readAt: now,
            })),
          ),
        ),
      );
      return rows.flat();
    });

  return Resource.entity({
    name: "report_cells",
    rowSchema: ReportCellSchema,
    version: "readAt",
    check: readReport(client, `${reportsPath}/ProfitAndLoss`).pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor }) => {
        const back = typeof pageCursor === "number" ? pageCursor : 0;
        return trackingCategories.pipe(
          Effect.flatMap((tracking) => readMonth(tracking, back)),
          Effect.map((rows) => ({
            rows,
            nextPageCursor: back + 1,
            hasMore: back + 1 < backfillMonths,
          })),
        );
      },
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: daily,
      fetch: () =>
        trackingCategories.pipe(
          Effect.flatMap((tracking) =>
            Effect.forEach(Array.range(0, changedMonths - 1), (back) => readMonth(tracking, back)),
          ),
          Effect.map((months) => months.flat()),
          Effect.flatMap((rows) =>
            Cursor.nowIsoDateTime.pipe(Effect.map((cursor) => ({ rows, cursor }))),
          ),
        ),
    }),
  });
};

const agedReports = [
  { report: "AgedReceivablesByContact", owed: "AccountsReceivable" },
  { report: "AgedPayablesByContact", owed: "AccountsPayable" },
] as const;

// One call per contact and report, so only contacts with money owed are read.
export const makeAgedReportCells = Effect.fnUntraced(function* (client: XeroClientService) {
  const contacts = allPages(contactsPageSize, (page) =>
    list(client, "Contacts", Schema.Struct(ContactFields), "/api.xro/2.0/Contacts", {
      params: { page, pageSize: contactsPageSize },
    }),
  );
  const read = contacts.pipe(
    Effect.flatMap((contacts) =>
      Effect.forEach(
        agedReports.flatMap(({ report, owed }) =>
          contacts
            .filter((contact) => (contact.Balances?.[owed]?.Outstanding ?? 0) !== 0)
            .map((contact) => ({ report, contactID: contact.ContactID })),
        ),
        ({ report, contactID }) =>
          readReport(client, `${reportsPath}/${report}`, { contactId: contactID }).pipe(
            Effect.map(
              Array.map((cell) => ({
                ...cell,
                id: [report, contactID, cell.rowPath, cell.columnIndex].join("|"),
                report,
                contactID,
              })),
            ),
          ),
      ),
    ),
    Effect.map((rows) => rows.flat()),
  );
  return Resource.entity({
    name: "aged_report_cells",
    rowSchema: AgedReportCellSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeTaxReports = Effect.fnUntraced(function* (client: XeroClientService) {
  const read = list(client, "Reports", ReportApiSchema, reportsPath).pipe(
    Effect.flatMap((published) =>
      Effect.forEach(published, ({ ReportID }) =>
        list(client, "Reports", ReportApiSchema, `${reportsPath}/${ReportID}`).pipe(
          Effect.map(
            Array.flatMap((report) =>
              cells(report.Rows ?? []).map((cell) => ({
                ...cell,
                id: [ReportID, cell.rowPath, cell.columnIndex].join("|"),
                reportID: ReportID ?? "",
                reportName: report.ReportName,
                reportType: report.ReportType,
                reportDate: report.ReportDate,
              })),
            ),
          ),
        ),
      ),
    ),
    Effect.map((rows) => rows.flat()),
  );
  return Resource.entity({
    name: "tax_reports",
    rowSchema: TaxReportCellSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

const TenNinetyNineApiSchema = Schema.Struct({
  Contacts: Schema.optional(Schema.NullOr(Schema.Array(Schema.Struct(TenNinetyNineFields)))),
});

export const makeTenNinetyNine = (client: XeroClientService) => {
  const readYear = (year: number) =>
    list(client, "Reports", TenNinetyNineApiSchema, `${reportsPath}/TenNinetyNine`, {
      params: { reportYear: year },
    }).pipe(
      Effect.map(
        Array.flatMap((report) =>
          (report.Contacts ?? []).map((contact) => ({
            ...contact,
            id: `${year}|${contact.ContactId}`,
            year,
          })),
        ),
      ),
    );
  return Resource.entity({
    name: "ten_ninety_nine",
    rowSchema: TenNinetyNineSchema,
    version: "readAt",
    check: DateTime.nowAsDate.pipe(
      Effect.flatMap((now) => readYear(now.getUTCFullYear())),
      Effect.asVoid,
    ),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: daily,
      fetch: () =>
        Effect.gen(function* () {
          const readAt = yield* DateTime.nowAsDate;
          const year = readAt.getUTCFullYear();
          const rows = yield* Effect.forEach([year - 1, year], readYear);
          return {
            rows: rows.flat().map((row) => ({ ...row, readAt })),
            cursor: readAt.toISOString(),
          };
        }),
    }),
  });
};
