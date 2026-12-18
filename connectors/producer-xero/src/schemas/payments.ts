import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { AllocationSchema, ContactRefSchema, LineItemSchema, PaymentRefSchema } from "./common";
import { DotNetDate, field, Optional, readAt } from "./shared";

const deleted = (what: string) =>
  field(Schema.optional(Schema.Boolean), `\`true\` when the ${what} was deleted.`);

/** Fields credit notes, overpayments and prepayments share. */
const creditFields = {
  Contact: field(Optional(ContactRefSchema), "Customer or supplier."),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  LineAmountTypes: field(Optional(Schema.String), "`Exclusive`, `Inclusive` or `NoTax`."),
  LineItems: field(Optional(Schema.Array(LineItemSchema)), "Lines."),
  SubTotal: field(Optional(Schema.Finite), "Total before tax."),
  TotalTax: field(Optional(Schema.Finite), "Total tax."),
  Total: field(Optional(Schema.Finite), "Total including tax."),
  CurrencyCode: field(Optional(Schema.String), "Currency."),
  CurrencyRate: field(Optional(Schema.Finite), "Exchange rate to the org's base currency."),
  RemainingCredit: field(Optional(Schema.Finite), "Credit not yet used."),
  Allocations: field(Optional(Schema.Array(AllocationSchema)), "Where the credit went."),
  Payments: field(Optional(Schema.Array(PaymentRefSchema)), "Refunds paid."),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const CreditNoteFields = {
  CreditNoteID: field(Schema.String, "Credit note ID."),
  CreditNoteNumber: field(Optional(Schema.String), "Credit note number."),
  Type: field(Schema.String, "`ACCRECCREDIT` (sales) or `ACCPAYCREDIT` (purchases)."),
  Status: field(
    Schema.String,
    "`DRAFT`, `SUBMITTED`, `AUTHORISED`, `PAID`, `VOIDED` or `DELETED`.",
  ),
  Reference: field(Optional(Schema.String), "Reference."),
  DueDate: field(Optional(DotNetDate), "Due date, at midnight UTC."),
  FullyPaidOnDate: field(Optional(DotNetDate), "Date it was fully used."),
  CISDeduction: field(Optional(Schema.Finite), "UK CIS deduction."),
  CISRate: field(Optional(Schema.Finite), "UK CIS deduction rate."),
  SentToContact: field(Optional(Schema.Boolean), "Whether it was marked as sent."),
  BrandingThemeID: field(Optional(Schema.String), "ID in `branding_themes`."),
  ...creditFields,
};

export const CreditNoteSchema = Schema.Struct({
  ...CreditNoteFields,
  readAt,
  _af_deleted: deleted("credit note"),
})
  .annotate({ description: "Credit notes, sales and purchases, with allocations." })
  .pipe(Iceberg.identifier("CreditNoteID"));

export const OverpaymentFields = {
  OverpaymentID: field(Schema.String, "Overpayment ID."),
  Type: field(Schema.String, "`RECEIVE-OVERPAYMENT` or `SPEND-OVERPAYMENT`."),
  Status: field(Schema.String, "`AUTHORISED`, `PAID` or `VOIDED`."),
  Reference: field(Optional(Schema.String), "Reference."),
  ...creditFields,
};

export const OverpaymentSchema = Schema.Struct({ ...OverpaymentFields, readAt })
  .annotate({ description: "Overpayments: money paid beyond what was owed, with allocations." })
  .pipe(Iceberg.identifier("OverpaymentID"));

export const PrepaymentFields = {
  PrepaymentID: field(Schema.String, "Prepayment ID."),
  Type: field(Schema.String, "`RECEIVE-PREPAYMENT` or `SPEND-PREPAYMENT`."),
  Status: field(Schema.String, "`AUTHORISED`, `PAID` or `VOIDED`."),
  Reference: field(Optional(Schema.String), "Xero puts the invoice number here."),
  InvoiceNumber: field(Optional(Schema.String), "Invoice number of a received prepayment."),
  BrandingThemeID: field(Optional(Schema.String), "ID in `branding_themes`."),
  ...creditFields,
};

export const PrepaymentSchema = Schema.Struct({ ...PrepaymentFields, readAt })
  .annotate({ description: "Prepayments: money paid before an invoice, with allocations." })
  .pipe(Iceberg.identifier("PrepaymentID"));

export const PaymentFields = {
  PaymentID: field(Schema.String, "Payment ID."),
  PaymentType: field(
    Optional(Schema.String),
    "Kind, such as `ACCRECPAYMENT`, `ACCPAYPAYMENT` or `ARCREDITPAYMENT`.",
  ),
  Status: field(Schema.String, "`AUTHORISED` or `DELETED`."),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  Amount: field(Optional(Schema.Finite), "Amount, in the document's currency."),
  BankAmount: field(Optional(Schema.Finite), "Amount, in the bank account's currency."),
  CurrencyRate: field(Optional(Schema.Finite), "Exchange rate."),
  Reference: field(Optional(Schema.String), "Reference."),
  IsReconciled: field(Optional(Schema.Boolean), "Whether it is reconciled."),
  Invoice: field(
    Optional(
      Schema.Struct({
        InvoiceID: field(Schema.String, "ID in `invoices`."),
        InvoiceNumber: field(Optional(Schema.String), "Invoice number."),
        Type: field(Optional(Schema.String), "`ACCREC` or `ACCPAY`."),
      }),
    ),
    "Invoice it pays.",
  ),
  CreditNote: field(
    Optional(
      Schema.Struct({
        CreditNoteID: field(Schema.String, "ID in `credit_notes`."),
        CreditNoteNumber: field(Optional(Schema.String), "Credit note number."),
      }),
    ),
    "Credit note it refunds.",
  ),
  Prepayment: field(
    Optional(Schema.Struct({ PrepaymentID: field(Schema.String, "ID in `prepayments`.") })),
    "Prepayment it refunds.",
  ),
  Overpayment: field(
    Optional(Schema.Struct({ OverpaymentID: field(Schema.String, "ID in `overpayments`.") })),
    "Overpayment it refunds.",
  ),
  Account: field(
    Optional(
      Schema.Struct({
        AccountID: field(Schema.String, "ID in `accounts`."),
        Code: field(Optional(Schema.String), "Account code."),
      }),
    ),
    "Bank account the money moved through.",
  ),
  BatchPaymentID: field(Optional(Schema.String), "ID in `batch_payments`, if part of one."),
  BankAccountNumber: field(Optional(Schema.String), "Supplier bank account it went to."),
  Particulars: field(Optional(Schema.String), "NZ bank particulars."),
  Details: field(Optional(Schema.String), "Details shown on the supplier's bank statement."),
  HasAccount: field(Optional(Schema.Boolean), "Whether it has a bank account."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const PaymentSchema = Schema.Struct({
  ...PaymentFields,
  readAt,
  _af_deleted: deleted("payment"),
})
  .annotate({ description: "Payments on invoices, credit notes, prepayments and overpayments." })
  .pipe(Iceberg.identifier("PaymentID"));
