import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { ContactRefSchema, LineItemSchema, TrackingSchema } from "./common";
import { DotNetDate, field, Optional, readAt, snapshotReadAt } from "./shared";

const deleted = (what: string) =>
  field(Schema.optional(Schema.Boolean), `\`true\` when the ${what} was deleted.`);

const AccountRefSchema = Schema.Struct({
  AccountID: field(Schema.String, "ID in `accounts`."),
  Code: field(Optional(Schema.String), "Account code."),
  Name: field(Optional(Schema.String), "Account name."),
});

const totals = {
  LineAmountTypes: field(Optional(Schema.String), "`Exclusive`, `Inclusive` or `NoTax`."),
  LineItems: field(Optional(Schema.Array(LineItemSchema)), "Lines."),
  SubTotal: field(Optional(Schema.Finite), "Total before tax."),
  TotalTax: field(Optional(Schema.Finite), "Total tax."),
  Total: field(Optional(Schema.Finite), "Total including tax."),
  CurrencyCode: field(Optional(Schema.String), "Currency."),
  CurrencyRate: field(Optional(Schema.Finite), "Exchange rate to the org's base currency."),
};

export const BankTransactionFields = {
  BankTransactionID: field(Schema.String, "Bank transaction ID."),
  Type: field(Schema.String, "Type, such as `SPEND`, `RECEIVE` or `SPEND-TRANSFER`."),
  Status: field(Schema.String, "`AUTHORISED`, `DELETED` or `VOIDED`."),
  Contact: field(Optional(ContactRefSchema), "Contact."),
  BankAccount: field(Optional(AccountRefSchema), "Bank account."),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  Reference: field(Optional(Schema.String), "Reference."),
  Url: field(Optional(Schema.String), "Link to a source document."),
  IsReconciled: field(Optional(Schema.Boolean), "Whether it is reconciled."),
  PrepaymentID: field(Optional(Schema.String), "ID in `prepayments`, if it made one."),
  OverpaymentID: field(Optional(Schema.String), "ID in `overpayments`, if it made one."),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  ...totals,
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const BankTransactionSchema = Schema.Struct({
  ...BankTransactionFields,
  readAt,
  _af_deleted: deleted("bank transaction"),
})
  .annotate({ description: "Spend and receive money transactions." })
  .pipe(Iceberg.identifier("BankTransactionID"));

export const BankTransferFields = {
  BankTransferID: field(Schema.String, "Bank transfer ID."),
  Status: field(Optional(Schema.String), "`AUTHORISED` or `DELETED`."),
  FromBankAccount: field(Optional(AccountRefSchema), "Account the money left."),
  ToBankAccount: field(Optional(AccountRefSchema), "Account the money went to."),
  Amount: field(Optional(Schema.Finite), "Amount."),
  CurrencyRate: field(Optional(Schema.Finite), "Exchange rate."),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  Reference: field(Optional(Schema.String), "Reference."),
  FromBankTransactionID: field(Optional(Schema.String), "ID in `bank_transactions`, source side."),
  ToBankTransactionID: field(Optional(Schema.String), "ID in `bank_transactions`, target side."),
  FromIsReconciled: field(Optional(Schema.Boolean), "Whether the source side is reconciled."),
  ToIsReconciled: field(Optional(Schema.Boolean), "Whether the target side is reconciled."),
  FromTracking: field(Optional(Schema.Array(TrackingSchema)), "Tracking on the source side."),
  ToTracking: field(Optional(Schema.Array(TrackingSchema)), "Tracking on the target side."),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  CreatedDateUTC: field(Optional(DotNetDate), "Time it was created."),
};

export const BankTransferSchema = Schema.Struct({
  ...BankTransferFields,
  readAt,
  _af_deleted: deleted("bank transfer"),
})
  .annotate({ description: "Transfers between bank accounts." })
  .pipe(Iceberg.identifier("BankTransferID"));

export const BatchPaymentFields = {
  BatchPaymentID: field(Schema.String, "Batch payment ID."),
  Type: field(Optional(Schema.String), "`PAYBATCH` or `RECBATCH`."),
  Status: field(Optional(Schema.String), "`AUTHORISED` or `DELETED`."),
  Account: field(
    Optional(Schema.Struct({ AccountID: field(Schema.String, "ID in `accounts`.") })),
    "Bank account.",
  ),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  Reference: field(Optional(Schema.String), "Reference."),
  Particulars: field(Optional(Schema.String), "NZ bank particulars."),
  Code: field(Optional(Schema.String), "NZ bank code."),
  Details: field(Optional(Schema.String), "Details for the bank."),
  Narrative: field(Optional(Schema.String), "UK bank narrative."),
  TotalAmount: field(Optional(Schema.Finite), "Total."),
  IsReconciled: field(Optional(Schema.Boolean), "Whether it is reconciled."),
  Payments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          PaymentID: field(Schema.String, "ID in `payments`."),
          Amount: field(Optional(Schema.Finite), "Amount."),
          Invoice: field(
            Optional(Schema.Struct({ InvoiceID: field(Schema.String, "ID in `invoices`.") })),
            "Invoice paid.",
          ),
        }),
      ),
    ),
    "Payments in the batch.",
  ),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const BatchPaymentSchema = Schema.Struct({
  ...BatchPaymentFields,
  readAt,
  _af_deleted: deleted("batch payment"),
})
  .annotate({ description: "Batch payments: several payments made or received at once." })
  .pipe(Iceberg.identifier("BatchPaymentID"));

export const ManualJournalFields = {
  ManualJournalID: field(Schema.String, "Manual journal ID."),
  Narration: field(Optional(Schema.String), "Description."),
  Status: field(Schema.String, "`DRAFT`, `POSTED`, `DELETED`, `VOIDED` or `ARCHIVED`."),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  LineAmountTypes: field(Optional(Schema.String), "`Exclusive`, `Inclusive` or `NoTax`."),
  Url: field(Optional(Schema.String), "Link to a source document."),
  ShowOnCashBasisReports: field(Optional(Schema.Boolean), "Whether cash reports show it."),
  JournalLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          LineAmount: field(Optional(Schema.Finite), "Amount. Debits are positive."),
          AccountID: field(Optional(Schema.String), "ID in `accounts`."),
          AccountCode: field(Optional(Schema.String), "Account code."),
          Description: field(Optional(Schema.String), "Description."),
          TaxType: field(Optional(Schema.String), "Tax type."),
          TaxAmount: field(Optional(Schema.Finite), "Tax."),
          Tracking: field(Optional(Schema.Array(TrackingSchema)), "Tracking."),
        }),
      ),
    ),
    "Lines.",
  ),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const ManualJournalSchema = Schema.Struct({
  ...ManualJournalFields,
  readAt,
  _af_deleted: deleted("manual journal"),
})
  .annotate({ description: "Manual journals." })
  .pipe(Iceberg.identifier("ManualJournalID"));

export const PurchaseOrderFields = {
  PurchaseOrderID: field(Schema.String, "Purchase order ID."),
  PurchaseOrderNumber: field(Optional(Schema.String), "Number."),
  Status: field(Schema.String, "`DRAFT`, `SUBMITTED`, `AUTHORISED`, `BILLED` or `DELETED`."),
  Contact: field(Optional(ContactRefSchema), "Supplier."),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  DeliveryDate: field(Optional(DotNetDate), "Delivery date."),
  ExpectedArrivalDate: field(Optional(DotNetDate), "Expected arrival date."),
  Reference: field(Optional(Schema.String), "Reference."),
  DeliveryAddress: field(Optional(Schema.String), "Delivery address."),
  AttentionTo: field(Optional(Schema.String), "Attention to."),
  Telephone: field(Optional(Schema.String), "Phone for delivery."),
  DeliveryInstructions: field(Optional(Schema.String), "Delivery instructions."),
  BrandingThemeID: field(Optional(Schema.String), "ID in `branding_themes`."),
  SentToContact: field(Optional(Schema.Boolean), "Whether it was marked as sent."),
  IsDiscounted: field(Optional(Schema.Boolean), "Whether a line has a discount."),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  ...totals,
  TotalDiscount: field(Optional(Schema.Finite), "Total of line discounts."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const PurchaseOrderSchema = Schema.Struct({
  ...PurchaseOrderFields,
  readAt,
  _af_deleted: deleted("purchase order"),
})
  .annotate({ description: "Purchase orders." })
  .pipe(Iceberg.identifier("PurchaseOrderID"));

export const QuoteFields = {
  QuoteID: field(Schema.String, "Quote ID."),
  QuoteNumber: field(Optional(Schema.String), "Number."),
  Status: field(Schema.String, "`DRAFT`, `SENT`, `DECLINED`, `ACCEPTED`, `INVOICED` or `DELETED`."),
  Contact: field(Optional(ContactRefSchema), "Customer."),
  Date: field(Optional(DotNetDate), "Date, at midnight UTC."),
  ExpiryDate: field(Optional(DotNetDate), "Expiry date."),
  Reference: field(Optional(Schema.String), "Reference."),
  Title: field(Optional(Schema.String), "Title."),
  Summary: field(Optional(Schema.String), "Summary."),
  Terms: field(Optional(Schema.String), "Terms."),
  BrandingThemeID: field(Optional(Schema.String), "ID in `branding_themes`."),
  ...totals,
  TotalDiscount: field(Optional(Schema.Finite), "Total of line discounts."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const QuoteSchema = Schema.Struct({ ...QuoteFields, readAt, _af_deleted: deleted("quote") })
  .annotate({ description: "Quotes." })
  .pipe(Iceberg.identifier("QuoteID"));

export const RepeatingInvoiceFields = {
  RepeatingInvoiceID: field(Schema.String, "Repeating invoice ID."),
  Type: field(Optional(Schema.String), "`ACCREC` or `ACCPAY`."),
  Status: field(Optional(Schema.String), "`DRAFT`, `AUTHORISED` or `DELETED`."),
  Contact: field(Optional(ContactRefSchema), "Customer or supplier."),
  Reference: field(Optional(Schema.String), "Reference."),
  BrandingThemeID: field(Optional(Schema.String), "ID in `branding_themes`."),
  ApprovedForSending: field(Optional(Schema.Boolean), "Whether Xero emails each invoice."),
  SendCopy: field(Optional(Schema.Boolean), "Whether the sender gets a copy."),
  MarkAsSent: field(Optional(Schema.Boolean), "Whether each invoice is marked as sent."),
  IncludePDF: field(Optional(Schema.Boolean), "Whether the email has a PDF."),
  Schedule: field(
    Optional(
      Schema.Struct({
        Period: field(Optional(Schema.Finite), "Repeat every this many units."),
        Unit: field(Optional(Schema.String), "`WEEKLY` or `MONTHLY`."),
        DueDate: field(Optional(Schema.Finite), "Due date number."),
        DueDateType: field(Optional(Schema.String), "How `DueDate` is counted."),
        StartDate: field(Optional(DotNetDate), "First invoice date."),
        NextScheduledDate: field(Optional(DotNetDate), "Next invoice date."),
        EndDate: field(Optional(DotNetDate), "Last invoice date."),
      }),
    ),
    "Schedule.",
  ),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  ...totals,
};

export const RepeatingInvoiceSchema = Schema.Struct({
  ...RepeatingInvoiceFields,
  readAt: snapshotReadAt,
  _af_deleted: deleted("repeating invoice"),
})
  .annotate({ description: "Repeating invoice templates and their schedules." })
  .pipe(Iceberg.identifier("RepeatingInvoiceID"));

export const LinkedTransactionFields = {
  LinkedTransactionID: field(Schema.String, "Linked transaction ID."),
  Type: field(Optional(Schema.String), "Always `BILLABLEEXPENSE` for now."),
  Status: field(Optional(Schema.String), "`APPROVED`, `DRAFT`, `ONDRAFT`, `BILLED` or `VOIDED`."),
  SourceTransactionID: field(Optional(Schema.String), "Bill or spend money it came from."),
  SourceLineItemID: field(Optional(Schema.String), "Line it came from."),
  SourceTransactionTypeCode: field(Optional(Schema.String), "`ACCPAY` or `SPEND`."),
  ContactID: field(Optional(Schema.String), "Customer it is billed to, in `contacts`."),
  TargetTransactionID: field(Optional(Schema.String), "Sales invoice it was billed on."),
  TargetLineItemID: field(Optional(Schema.String), "Line it was billed on."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const LinkedTransactionSchema = Schema.Struct({
  ...LinkedTransactionFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "Billable expenses linked to sales invoices." })
  .pipe(Iceberg.identifier("LinkedTransactionID"));
