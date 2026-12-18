import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, readAt, readTime, Timestamp } from "./shared";

export const InvoiceFields = {
  id: field(Schema.String, "ID."),
  label: field(Schema.String, "Label or reference number of the invoice."),
  total: field(Schema.String, "Total invoice amount, including fees and VAT."),
  amount: field(Optional(Schema.String), "Billed amount of the invoice."),
  status: field(
    Schema.String,
    "Current status of the invoice: `pending`, `paid`, `processing`, `credited`, `refunded`.",
  ),
  vat_id: field(Schema.NullOr(Schema.String), "VAT identification number related to the invoice."),
  paid_at: field(Optional(Timestamp), "Time the invoice was paid. Empty until it is paid."),
  currency: field(Schema.String, "Three-letter currency code for the invoice."),
  deel_fee: field(Optional(Schema.String), "Fee charged by Deel."),
  due_date: field(
    Schema.NullOr(Timestamp),
    "Date and time when the invoice is due (ISO-8601 format).",
  ),
  issued_at: field(
    Schema.NullOr(Timestamp),
    "Date and time when the invoice was issued (ISO-8601 format).",
  ),
  vat_total: field(Schema.NullOr(Schema.String), "Total amount of VAT charged on the invoice."),
  created_at: field(Timestamp, "Date and time when the invoice was created (ISO-8601 format)."),
  is_overdue: field(Schema.NullOr(Schema.Boolean), "Whether the invoice is overdue."),
  contract_id: field(Schema.NullOr(Schema.String), "ID."),
  vat_percentage: field(Schema.NullOr(Schema.String), "Percentage of VAT charged on the invoice."),
  recipient_legal_entity_id: field(Optional(Schema.String), "ID."),
};

export const InvoiceSchema = Schema.Struct({ ...InvoiceFields, readTime })
  .annotate({ description: "Invoices of worker pay, every status." })
  .pipe(Iceberg.identifier("id"));

export const DeelInvoiceFields = {
  id: field(Schema.String, "ID."),
  label: field(Schema.String, "Label of the invoice."),
  total: field(Schema.String, "Total invoice amount including Fee and VAT."),
  status: field(
    Schema.String,
    "Current status of the invoice: `pending`, `paid`, `processing`, `canceled`, `skipped`, `failed`, `refunded`.",
  ),
  currency: field(Schema.String, "Currency code."),
  created_at: field(Schema.NullOr(Timestamp), "Time."),
};

export const DeelInvoiceSchema = Schema.Struct({ ...DeelInvoiceFields, readAt })
  .annotate({ description: "Invoices of Deel's own fees." })
  .pipe(Iceberg.identifier("id"));

export const PaymentFields = {
  id: field(Schema.String, "ID."),
  label: field(Optional(Schema.String), "Descriptive label for the payment."),
  total: field(
    Optional(Schema.String),
    "Original invoice total before any credits or balance were applied.",
  ),
  status: field(Optional(Schema.String), "Status of the payment: `paid`, `processing`."),
  paid_at: field(Optional(Timestamp), "Date and time when the payment was completed."),
  timezone: field(
    Optional(Schema.String),
    "Timezone offset in ISO 8601 format (e.g., +02:00, -05:00).",
  ),
  total_due: field(
    Optional(Schema.String),
    "Amount due for the payment after applying any credits or balance.",
  ),
  created_at: field(Optional(Timestamp), "Date and time when the payment was created."),
  deel_reference: field(Optional(Schema.String), "Deel reference identifier for the payment."),
  payment_method: field(
    Optional(
      Schema.Struct({
        type: field(Optional(Schema.String), "Type of payment method used for the transaction."),
      }),
    ),
    "Payment method details for the transaction.",
  ),
  payment_currency: field(
    Optional(Schema.String),
    "Three or four-letter currency code for the payment, following ISO 4217 (e.g., USD, USDC).",
  ),
  general_funds_used: field(
    Optional(
      Schema.Struct({
        amount: field(
          Optional(Schema.String),
          "Amount deducted from general funds, in the payment currency.",
        ),
        original_amount: field(
          Optional(Schema.String),
          "Amount deducted from general funds, in the original currency it was held in.",
        ),
        original_currency: field(
          Optional(Schema.String),
          "Currency in which the general funds were held, following ISO 4217 (e.g., USD, USDC).",
        ),
      }),
    ),
    "Amount paid using the client's general balance funds.",
  ),
  deel_granted_credits_used: field(
    Optional(
      Schema.Struct({
        amount: field(
          Optional(Schema.String),
          "Amount deducted from Deel-granted credits, in the payment currency.",
        ),
        original_amount: field(
          Optional(Schema.String),
          "Amount deducted from Deel-granted credits, in the original currency they were held in.",
        ),
        original_currency: field(
          Optional(Schema.String),
          "Currency in which the Deel-granted credits were held, following ISO 4217 (e.g., USD, USDC).",
        ),
      }),
    ),
    "Amount paid using Deel-granted credits.",
  ),
  prepaid_billing_credits_used: field(
    Optional(
      Schema.Struct({
        amount: field(
          Optional(Schema.String),
          "Amount deducted from prepaid billing credits, in the payment currency.",
        ),
        original_amount: field(
          Optional(Schema.String),
          "Amount deducted from prepaid billing credits, in the original currency they were held in.",
        ),
        original_currency: field(
          Optional(Schema.String),
          "Currency in which the prepaid billing credits were held, following ISO 4217 (e.g., USD, USDC).",
        ),
      }),
    ),
    "Amount paid using prepaid billing credits.",
  ),
  eor_early_invoicing_funds_used: field(
    Optional(
      Schema.Struct({
        amount: field(
          Optional(Schema.String),
          "Amount deducted from EOR early invoicing funds, in the payment currency.",
        ),
        original_amount: field(
          Optional(Schema.String),
          "Amount deducted from EOR early invoicing funds, in the original currency they were held in.",
        ),
        original_currency: field(
          Optional(Schema.String),
          "Currency in which the EOR early invoicing funds were held, following ISO 4217 (e.g., USD, USDC).",
        ),
      }),
    ),
    "Amount paid using EOR early invoicing funds.",
  ),
};

export const PaymentSchema = Schema.Struct({ ...PaymentFields, readTime })
  .annotate({
    description: "Payments the organization made to Deel, each covering one or more invoices.",
  })
  .pipe(Iceberg.identifier("id"));

export const RefundStatementFields = {
  id: field(Schema.String, "ID."),
  label: field(Schema.String, "Descriptive label for the refund statement."),
  amount: field(Schema.String, "Amount of the payment."),
  status: field(
    Schema.String,
    "Status of the refund statement: `paid`, `processing`, `cancelled`, `failed`.",
  ),
  paid_at: field(Optional(Timestamp), "Date and time when the refund statement was completed."),
  currency: field(Schema.String, "Three-letter currency code for the payment, following ISO 4217."),
  created_at: field(Timestamp, "Date and time when the refund statement was created."),
  payment_method: field(
    Schema.String,
    "Method of payment used for the refund statement: `bank_transfer`, `client_balance`.",
  ),
};

export const RefundStatementSchema = Schema.Struct({
  ...RefundStatementFields,
  readTime,
})
  .annotate({ description: "Refunds Deel paid back to the organization." })
  .pipe(Iceberg.identifier("id"));

export const InvoiceAdjustmentFields = {
  id: field(Schema.String, "ID."),
  type: field(Schema.String, "Type of invoice adjustment."),
  scale: field(
    Optional(Schema.String),
    "Predefined scale used to calculate the adjustment amount.",
  ),
  status: field(
    Schema.NullOr(Schema.String),
    "Current processing status of the invoice adjustment.",
  ),
  contract: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      type: field(Schema.String, "Type of the contract."),
      title: field(Schema.String, "Human-readable contract title."),
    }),
    "Contract associated with this invoice adjustment.",
  ),
  quantity: field(Schema.NullOr(Schema.Finite), "Quantity used to calculate the total amount."),
  worksheet: field(
    Schema.NullOr(
      Schema.Struct({
        days: field(Schema.Finite, "Number of days reported."),
        hours: field(Schema.Finite, "Number of hours reported."),
        weeks: field(Schema.Finite, "Number of weeks reported."),
        minutes: field(Schema.Finite, "Number of minutes reported."),
      }),
    ),
    "Breakdown of time used for time-based calculations.",
  ),
  attachment: field(
    Schema.NullOr(
      Schema.Struct({
        key: field(Schema.String, "Deprecated."),
        filename: field(
          Schema.String,
          "Original filename of the uploaded attachment, download link can be found on the individual invoice adjustment endpoint.",
        ),
      }),
    ),
    "File attachment linked to the invoice adjustment.",
  ),
  created_at: field(Timestamp, "Time the adjustment was created (ISO-8601)."),
  invoice_id: field(
    Optional(Schema.Finite),
    "Identifier of the generated invoice this adjustment belongs to.",
  ),
  description: field(
    Schema.NullOr(Schema.String),
    "Human-readable explanation of the invoice adjustment.",
  ),
  reported_by: field(
    Schema.Struct({
      id: field(Schema.optionalKey(Json), "ID."),
      full_name: field(Optional(Schema.String), "Full name of the reporting user."),
    }),
    "User who reported the invoice adjustment.",
  ),
  reviewed_by: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Schema.optionalKey(Json), "ID."),
        remarks: field(Schema.NullOr(Schema.String), "Reviewer remarks or decision notes."),
        full_name: field(Optional(Schema.String), "Full name of the reviewer."),
        reviewed_at: field(Schema.NullOr(Schema.String), "Time the review occurred."),
      }),
    ),
    "Reviewer information if the adjustment has been reviewed.",
  ),
  custom_scale: field(Optional(Schema.String), "Custom scale label defined by the client."),
  total_amount: field(Schema.String, "Total monetary value of the invoice adjustment."),
  currency_code: field(Schema.NullOr(Schema.String), "ISO 4217 currency code used for the amount."),
  payment_cycle: field(
    Schema.Struct({
      end_date: field(Optional(Timestamp), "End date of the payment cycle."),
      start_date: field(Optional(Timestamp), "Start date of the payment cycle."),
    }),
    "Payment cycle associated with this adjustment.",
  ),
  date_submitted: field(Optional(Timestamp), "Time the adjustment was submitted for review."),
  hourlyReportPreset: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "Id of assigned preset."),
        rate: field(Optional(Schema.Finite), "Assigned preset rate."),
        title: field(Optional(Schema.String), "Description of assigned preset."),
      }),
    ),
    "Hourlyreportpreset.",
  ),
};

export const InvoiceAdjustmentSchema = Schema.Struct({
  ...InvoiceAdjustmentFields,
  readTime,
})
  .annotate({
    description: "Invoice line items: bonuses, expenses, deductions and other adjustments.",
  })
  .pipe(Iceberg.identifier("id"));

export const AdjustmentCategoryFields = {
  id: field(Schema.String, "ID of the adjustment category."),
  name: field(Optional(Schema.String), "Name of the adjustment category."),
  label: field(Optional(Schema.String), "Label of the adjustment category."),
  unit_type: field(Optional(Schema.String), "Unit type of the adjustment category."),
};

export const AdjustmentCategorySchema = Schema.Struct({
  ...AdjustmentCategoryFields,
  readAt,
})
  .annotate({ description: "Categories of payroll adjustments." })
  .pipe(Iceberg.identifier("id"));

export const PaymentBreakdownFields = {
  key: field(Schema.String, "Payment ID, contract ID and invoice ID, joined by `:`."),
  payment_id: field(Schema.String, "Payment in `payments`."),
  date: field(Optional(Timestamp), "Date associated with the payment breakdown."),
  work: field(
    Optional(Schema.String),
    "Base payment amount for work performed, including regular salary/wages and off-cycle payments.",
  ),
  bonus: field(Optional(Schema.String), "Additional bonus payment amount awarded to the worker."),
  total: field(Optional(Schema.String), "Total payment due for this breakdown item."),
  others: field(Optional(Schema.String), "Other payment amounts."),
  currency: field(Optional(Schema.String), "Currency code for this payment."),
  expenses: field(Optional(Schema.String), "Expenses related to the payment."),
  group_id: field(Optional(Schema.String), "ID."),
  overtime: field(Optional(Schema.String), "Overtime payment amount."),
  pro_rata: field(Optional(Schema.String), "Pro-rated payment amount."),
  approvers: field(
    Optional(Schema.String),
    "Comma-separated list of names of people who approved this payment.",
  ),
  frequency: field(
    Optional(Schema.String),
    "Work unit scale from the contractor's work statement: `hourly`, `daily`, `weekly`, `biweekly`, `semimonthly`, `monthly`, `custom`, ``.",
  ),
  adjustment: field(Optional(Schema.String), "Adjustment amount for the payment."),
  deductions: field(Optional(Schema.String), "Deductions from the payment."),
  invoice_id: field(Optional(Schema.String), "ID."),
  commissions: field(Optional(Schema.String), "Commissions included in the payment."),
  contract_id: field(
    Optional(Schema.String),
    "Public identifier of the contract this line item belongs to.",
  ),
  approve_date: field(
    Optional(Schema.String),
    "Date when the work report was approved by designated approvers.",
  ),
  payment_date: field(Optional(Timestamp), "Date when the payment was made."),
  contract_type: field(Optional(Schema.String), "Type of contract this payment relates to."),
  processing_fee: field(Optional(Schema.String), "Processing fee amount applied to the payment."),
  contract_country: field(Optional(Schema.String), "Country where the contract is established."),
  contractor_email: field(Optional(Schema.String), "Email address of the worker."),
  payment_currency: field(Optional(Schema.String), "Currency in which the payment was processed."),
  contractor_pic_url: field(Optional(Schema.String), "URL to the worker's Deel avatar."),
  contract_start_date: field(Optional(Schema.String), "Start date of the contract."),
  general_ledger_account: field(
    Optional(Schema.String),
    "General ledger account code or name for accounting purposes.",
  ),
  total_payment_currency: field(Optional(Schema.String), "Total payment in the payment currency."),
  contractor_employee_name: field(Optional(Schema.String), "Name of the worker."),
  contractor_unique_identifier: field(Optional(Schema.String), "ID."),
};

export const PaymentBreakdownSchema = Schema.Struct({
  ...PaymentBreakdownFields,
  readAt,
})
  .annotate({
    description:
      "What each payment paid, per contract and invoice: work, bonuses, expenses and fees.",
  })
  .pipe(Iceberg.identifier("key"));

export const RefundBreakdownFields = {
  key: field(Schema.String, "Refund statement ID and line ID, joined by `:`."),
  refund_statement_id: field(Schema.String, "Refund statement in `refund_statements`."),
  id: field(Schema.String, "Public id of the credit note (or credit statement line) invoice."),
  label: field(Schema.String, "Display label (sequencing label or description fallback)."),
  amount: field(Schema.String, "Credit amount; typically negative for credits."),
  currency: field(Schema.String, "ISO 4217 currency code."),
  contract_id: field(
    Optional(Schema.String),
    "Contract `oid` when the credit note is tied to a contract; otherwise null.",
  ),
  original_invoice_id: field(
    Optional(Schema.String),
    "Public id of the invoice being credited when applicable; `null` when not linked.",
  ),
};

export const RefundBreakdownSchema = Schema.Struct({ ...RefundBreakdownFields, readAt })
  .annotate({ description: "Credit-note lines of each refund statement." })
  .pipe(Iceberg.identifier("key"));
