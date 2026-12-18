import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { DotNetDate, field, Optional, readAt, snapshotReadAt } from "./shared";

const CellSchema = Schema.Struct({
  Value: Optional(Schema.String),
  Attributes: Optional(Schema.Array(Schema.Struct({ Id: Schema.String, Value: Schema.String }))),
});

export interface ReportRow {
  readonly RowType: string;
  readonly Title?: string | null;
  readonly Cells?: ReadonlyArray<typeof CellSchema.Type> | null;
  readonly Rows?: ReadonlyArray<ReportRow> | null;
}

const ReportRowSchema: Schema.Codec<ReportRow> = Schema.Struct({
  RowType: Schema.String,
  Title: Optional(Schema.String),
  Cells: Optional(Schema.Array(CellSchema)),
  Rows: Optional(Schema.Array(Schema.suspend(() => ReportRowSchema))),
});

export const ReportApiSchema = Schema.Struct({
  ReportID: Optional(Schema.String),
  ReportName: Optional(Schema.String),
  ReportType: Optional(Schema.String),
  ReportTitles: Optional(Schema.Array(Schema.String)),
  ReportDate: Optional(Schema.String),
  UpdatedDateUTC: Optional(DotNetDate),
  Rows: Optional(Schema.Array(ReportRowSchema)),
});

/** Columns every flattened report cell has. */
const cellFields = {
  id: field(Schema.String, "Key built from the report, its options, the row and the column."),
  rowPath: field(Schema.String, "Position of the row in the report, such as `2.0`."),
  section: field(Schema.String, "Title of the section the row is in."),
  rowType: field(Schema.String, "`Row` or `SummaryRow`."),
  rowLabel: field(Schema.String, "Value of the row's first cell, such as the account name."),
  columnIndex: field(Schema.Finite, "Position of the cell in the row. `0` is the label."),
  column: field(Schema.String, "Header of the column, such as a date or a tracking option."),
  value: field(Schema.String, "Cell text as Xero shows it."),
  amount: field(Optional(Schema.Finite), "Cell value as a number, when it is one."),
  accountID: field(Optional(Schema.String), "ID in `accounts`, when the row is an account."),
  invoiceID: field(Optional(Schema.String), "ID in `invoices`, when the row is an invoice."),
};

export const ReportCellSchema = Schema.Struct({
  ...cellFields,
  report: field(
    Schema.String,
    "`ProfitAndLoss`, `BalanceSheet`, `TrialBalance`, `BankSummary`, `BudgetSummary` or `ExecutiveSummary`.",
  ),
  basis: field(Schema.String, "`accrual`, or `cash` for reports run on payments only."),
  trackingCategoryID: field(
    Optional(Schema.String),
    "Tracking category the columns are split by, in `tracking_categories`.",
  ),
  periodStart: field(Schema.Date, "First day of the month, at midnight UTC."),
  periodEnd: field(Schema.Date, "Last day of the month, at midnight UTC."),
  readAt,
})
  .annotate({
    description:
      "Monthly financial reports, one row per cell. Months change when back-dated entries are posted, so the last 13 are read again daily.",
  })
  .pipe(Iceberg.identifier("id"));

export const AgedReportCellSchema = Schema.Struct({
  ...cellFields,
  report: field(Schema.String, "`AgedReceivablesByContact` or `AgedPayablesByContact`."),
  contactID: field(Schema.String, "ID in `contacts`."),
  readAt: snapshotReadAt,
})
  .annotate({
    description:
      "Aged receivables and payables for each contact with money owed, one row per cell.",
  })
  .pipe(Iceberg.identifier("id"));

export const TaxReportCellSchema = Schema.Struct({
  ...cellFields,
  reportID: field(Schema.String, "ID of the published tax report."),
  reportName: field(Optional(Schema.String), "Name, such as `Activity Statement`."),
  reportType: field(Optional(Schema.String), "Type of report."),
  reportDate: field(Optional(Schema.String), "Date Xero shows on the report."),
  readAt: snapshotReadAt,
})
  .annotate({
    description: "Published tax reports, such as BAS and GST returns, one row per cell.",
  })
  .pipe(Iceberg.identifier("id"));

const box = (n: number) => field(Optional(Schema.Finite), `Box ${n} amount.`);

export const TenNinetyNineFields = {
  ContactId: field(Schema.String, "ID in `contacts`."),
  Name: field(Optional(Schema.String), "Name."),
  LegalName: field(Optional(Schema.String), "Legal name."),
  BusinessName: field(Optional(Schema.String), "Business name."),
  FederalTaxClassification: field(Optional(Schema.String), "Federal tax classification."),
  FederalTaxIDType: field(Optional(Schema.String), "`SSN` or `EIN`."),
  TaxID: field(Optional(Schema.String), "Tax ID of the contractor."),
  Email: field(Optional(Schema.String), "Email."),
  StreetAddress: field(Optional(Schema.String), "Street address."),
  City: field(Optional(Schema.String), "City."),
  State: field(Optional(Schema.String), "State."),
  Zip: field(Optional(Schema.String), "ZIP code."),
  Box1: box(1),
  Box2: box(2),
  Box3: box(3),
  Box4: box(4),
  Box5: box(5),
  Box6: box(6),
  Box7: box(7),
  Box8: box(8),
  Box9: box(9),
  Box10: box(10),
  Box11: box(11),
  Box13: box(13),
  Box14: box(14),
};

export const TenNinetyNineSchema = Schema.Struct({
  id: field(Schema.String, "Key: the year and the contact."),
  year: field(Schema.Finite, "Tax year."),
  ...TenNinetyNineFields,
  readAt,
})
  .annotate({ description: "US 1099 amounts per contractor, this year and last." })
  .pipe(Iceberg.identifier("id"));
