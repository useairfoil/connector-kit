import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import {
  ContactRefSchema,
  CreditNoteRefSchema,
  LineItemSchema,
  OverpaymentRefSchema,
  PaymentRefSchema,
  PrepaymentRefSchema,
} from "./common";
import { DotNetDate, field, Optional, readAt } from "./shared";

export const InvoiceFields = {
  InvoiceID: field(Schema.String, "Invoice ID."),
  Type: field(Schema.String, "`ACCREC` for a sales invoice, `ACCPAY` for a bill."),
  InvoiceNumber: field(Optional(Schema.String), "Invoice number."),
  Reference: field(Optional(Schema.String), "Reference."),
  Status: field(
    Schema.String,
    "`DRAFT`, `SUBMITTED`, `AUTHORISED`, `PAID`, `VOIDED` or `DELETED`.",
  ),
  Contact: field(Optional(ContactRefSchema), "Customer or supplier."),
  Date: field(Optional(DotNetDate), "Issue date, at midnight UTC."),
  DueDate: field(Optional(DotNetDate), "Due date, at midnight UTC."),
  ExpectedPaymentDate: field(
    Optional(DotNetDate),
    "Expected payment date on a sales invoice, if set.",
  ),
  PlannedPaymentDate: field(Optional(DotNetDate), "Planned payment date on a bill, if set."),
  FullyPaidOnDate: field(Optional(DotNetDate), "Date the invoice was fully paid."),
  LineAmountTypes: field(
    Optional(Schema.String),
    "Whether line amounts include tax: `Exclusive`, `Inclusive` or `NoTax`.",
  ),
  LineItems: field(Optional(Schema.Array(LineItemSchema)), "Lines of the invoice."),
  CurrencyCode: field(Optional(Schema.String), "Currency, such as `AUD`."),
  CurrencyRate: field(Optional(Schema.Finite), "Exchange rate to the org's base currency."),
  SubTotal: field(Optional(Schema.Finite), "Total before tax."),
  TotalTax: field(Optional(Schema.Finite), "Total tax."),
  Total: field(Optional(Schema.Finite), "Total including tax."),
  TotalDiscount: field(Optional(Schema.Finite), "Total of line discounts."),
  RoundingAmount: field(Optional(Schema.Finite), "Rounding added to reach `Total`."),
  AmountDue: field(Optional(Schema.Finite), "Amount still to be paid."),
  AmountPaid: field(Optional(Schema.Finite), "Amount paid."),
  AmountCredited: field(
    Optional(Schema.Finite),
    "Amount covered by credit notes, prepayments and overpayments.",
  ),
  CISDeduction: field(Optional(Schema.Finite), "UK CIS deduction."),
  CISRate: field(Optional(Schema.Finite), "UK CIS deduction rate."),
  BrandingThemeID: field(Optional(Schema.String), "ID of the theme in `branding_themes`."),
  RepeatingInvoiceID: field(
    Optional(Schema.String),
    "ID of the repeating invoice that made it, in `repeating_invoices`.",
  ),
  Url: field(Optional(Schema.String), "Link to a source document."),
  SentToContact: field(Optional(Schema.Boolean), "Whether it was marked as sent."),
  IsDiscounted: field(Optional(Schema.Boolean), "Whether a line has a discount."),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  Payments: field(Optional(Schema.Array(PaymentRefSchema)), "Payments on the invoice."),
  CreditNotes: field(Optional(Schema.Array(CreditNoteRefSchema)), "Credit notes applied."),
  Prepayments: field(Optional(Schema.Array(PrepaymentRefSchema)), "Prepayments applied."),
  Overpayments: field(Optional(Schema.Array(OverpaymentRefSchema)), "Overpayments applied."),
  UpdatedDateUTC: field(
    Optional(DotNetDate),
    "Time Xero last changed it. Some changes, such as the due date, don't move it.",
  ),
};

export const InvoiceSchema = Schema.Struct({
  ...InvoiceFields,
  readAt,
  _af_deleted: field(Schema.optional(Schema.Boolean), "`true` when the invoice was deleted."),
})
  .annotate({ description: "Invoices: sales invoices (`ACCREC`) and bills (`ACCPAY`)." })
  .pipe(Iceberg.identifier("InvoiceID"));
