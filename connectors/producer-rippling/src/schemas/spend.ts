import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { Base, field, Json, Money, Num, Optional, readAt } from "./shared";

// File links are signed and expire, so only names are kept.
const Attachment = Schema.Struct({
  file_name: field(Optional(Schema.String), "File name."),
  uploaded_at: field(Optional(Schema.String), "Time the file was uploaded."),
  uploaded_by_id: field(Optional(Schema.String), "Worker who uploaded the file."),
});

const FileName = Schema.Struct({
  file_name: field(Optional(Schema.String), "File name."),
});

const GlVendor = Schema.Struct({
  id: field(Optional(Schema.String), "Rippling ID of the accounting vendor."),
  gl_vendor_id: field(Optional(Schema.String), "Vendor ID in the accounting system."),
  name: field(Optional(Schema.String), "Vendor name in the accounting system."),
});

const LineItem = Schema.Struct({
  id: field(Optional(Schema.String), "Line ID. Null on some older lines."),
  amount: field(Optional(Money), "Amount of this split, in the merchant currency."),
  tax_amount: field(Optional(Money), "Tax on this split, in the merchant currency."),
  category_id: field(Optional(Schema.String), "Finance category ID."),
  category_name: field(Optional(Schema.String), "Finance category name."),
  memo: field(Optional(Schema.String), "Memo on this split."),
  dimension_choices: field(
    Schema.optionalKey(Json),
    "Chosen dimension values as JSON, by dimension ID. `DEPARTMENT` and `WORK_LOCATION` are built in. Each value is a job code ID.",
  ),
  gl_billable: field(Optional(Schema.String), "`BILLABLE` or `NOT_BILLABLE` to `gl_customer`."),
  gl_customer: field(Optional(Schema.String), "Customer ID in the accounting system."),
  gl_tax_code: field(Optional(Schema.String), "Rippling ID of the accounting tax code."),
  amortized: field(Optional(Schema.Boolean), "Whether this split is amortized."),
  start_date: field(Optional(Schema.String), "Start of the amortization period."),
  end_date: field(Optional(Schema.String), "End of the amortization period."),
  gl_amortization_schedule: field(
    Schema.optionalKey(Json),
    "Amortization schedule in the accounting system, as JSON.",
  ),
  gl_amortization_template: field(
    Schema.optionalKey(Json),
    "Amortization template in the accounting system, as JSON.",
  ),
  prepaid_account: field(
    Schema.optionalKey(Json),
    "Prepaid asset account for amortization by Rippling, as JSON.",
  ),
});

/** Fields bills, card transactions and reimbursements share. */
const SpendFields = {
  ...Base,
  worker_id: field(Optional(Schema.String), "Worker who made the transaction."),
  entity_id: field(Optional(Schema.String), "Legal entity the transaction belongs to."),
  vendor_id: field(Optional(Schema.String), "Finance vendor ID."),
  memo: field(Optional(Schema.String), "Memo on the transaction."),
  accounting_date: field(Optional(Schema.String), "Date booked in the accounting system."),
  company_amount: field(Optional(Money), "Amount in the company's home currency."),
  merchant_amount: field(Optional(Money), "Amount charged, in the merchant currency."),
  gl_sync_state: field(
    Optional(Schema.String),
    "Sync to the accounting system, such as `FOR_REVIEW`, `PENDING_SYNC`, `SYNCED`, `ERROR` or `DO_NOT_SYNC`.",
  ),
  gl_vendor: field(Optional(GlVendor), "Vendor in the accounting system."),
  line_items: field(Optional(Schema.Array(LineItem)), "Category splits of the amount."),
};

const approvalStatus = field(
  Optional(Schema.String),
  "Approval status: `DRAFT`, `PENDING`, `REQUESTED`, `APPROVED`, `REJECTED`, `FINALIZED`, `ACTIONED` (paid), `CANCELLED` or `FAILED`.",
);

const attachments = field(Optional(Schema.Array(Attachment)), "Attached files.");

export const BillFields = {
  ...SpendFields,
  approval_status: approvalStatus,
  attachments,
  transaction_type: field(Optional(Schema.String), "Always `BILL_PAYMENT`."),
  invoice_number: field(Optional(Schema.String), "Invoice number."),
  invoice_date: field(Optional(Schema.String), "Invoice date."),
  invoice: field(Optional(FileName), "Invoice file."),
  due_date: field(Optional(Schema.String), "Invoice due date."),
  parent_bill_id: field(Optional(Schema.String), "Bill this payment was split from."),
  submitter_id: field(Optional(Schema.String), "Bill manager who submitted the bill."),
  credit_method: field(
    Optional(Schema.String),
    "How the vendor is paid, such as `ACH`, `WIRE`, `CHECK`, `GLOBAL_ORDER` or `MANUALLY_PAID`.",
  ),
  payment_amount: field(Optional(Money), "Amount paid to the vendor, in the payment currency."),
  payment_method_fee: field(Optional(Money), "Payment fee, in the company's home currency."),
  payment_schedule_setting: field(Optional(Schema.String), "`SCHEDULE_NOW` or `SKIP_FOR_NOW`."),
  payment_velocity: field(Optional(Schema.String), "`TWO_DAY` or `FOUR_DAY`."),
  scheduled_payment_date: field(Optional(Schema.String), "Date used to estimate the payment."),
  estimated_payment_arrival: field(Optional(Schema.String), "Date the vendor should get paid."),
  vendor_paid_date: field(Optional(Schema.String), "Date the vendor was paid."),
  vendor_memo: field(Optional(Schema.String), "Memo sent with the payment."),
};

export const BillSchema = Schema.Struct(BillFields)
  .annotate({ description: "Bills from vendors." })
  .pipe(Iceberg.identifier("id"));

export const CardTransactionFields = {
  ...SpendFields,
  approval_status: approvalStatus,
  attachments,
  transaction_type: field(Optional(Schema.String), "`CARD_TRANSACTION` or `CARD_AUTHORIZATION`."),
  transaction_date: field(Optional(Schema.String), "Time of the purchase or hold."),
  authorization_state: field(
    Optional(Schema.String),
    "Hold state: `PENDING`, `CLOSED`, `REVERSED` or `EXPIRED`. Null on posted transactions.",
  ),
  card_id: field(Optional(Schema.String), "Finance card ID."),
  receipts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          file_name: field(Optional(Schema.String), "File name."),
          content_type: field(Optional(Schema.String), "MIME type, such as `application/pdf`."),
        }),
      ),
    ),
    "Receipt files, up to 5. Null when the token can't read receipts.",
  ),
};

export const CardTransactionSchema = Schema.Struct(CardTransactionFields)
  .annotate({ description: "Card transactions and holds." })
  .pipe(Iceberg.identifier("id"));

const Place = Schema.Struct({
  address: field(Optional(Schema.String), "Address."),
  coordinates: field(
    Optional(
      Schema.Struct({
        latitude: field(Optional(Num), "Latitude."),
        longitude: field(Optional(Num), "Longitude."),
      }),
    ),
    "Coordinates.",
  ),
});

export const ReimbursementFields = {
  ...SpendFields,
  approval_status: approvalStatus,
  attachments,
  transaction_type: field(
    Optional(Schema.String),
    "`REIMBURSEMENT`, `MILEAGE_REIMBURSEMENT` or `PER_DIEM_REIMBURSEMENT`.",
  ),
  transaction_date: field(Optional(Schema.String), "Time of the expense."),
  receipt: field(Optional(FileName), "Receipt file."),
  payout_amount: field(Optional(Money), "Amount paid to the worker."),
  payout_date: field(Optional(Schema.String), "Date the worker is paid."),
  payout_method: field(
    Optional(Schema.String),
    "How the worker is paid, such as `US_PAYROLL`, `GLOBAL_PAYROLL`, `DIRECT_DEPOSIT` or `MANUAL`.",
  ),
  mileage_rate_id: field(Optional(Schema.String), "Mileage rate ID. Mileage only."),
  distance: field(Optional(Num), "Trip length in the mileage rate's units."),
  start_location: field(Optional(Place), "Start of the trip. Mileage only."),
  end_location: field(Optional(Place), "End of the trip. Mileage only."),
  waypoints: field(Optional(Schema.Array(Place)), "Stops on the trip. Mileage only."),
  per_diem_rate_id: field(Optional(Schema.String), "Per diem rate ID. Per diem only."),
  trip_start_date: field(Optional(Schema.String), "Trip start date. Per diem only."),
  trip_end_date: field(Optional(Schema.String), "Trip end date. Per diem only."),
  per_diem_line_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          sub_rate_id: field(Optional(Schema.String), "Sub-rate ID."),
          sub_rate_type: field(Optional(Schema.String), "`FULL_DAY`, `MEALS` or `OTHERS`."),
          label: field(Optional(Schema.String), "Sub-rate label."),
          line_type: field(
            Optional(Schema.String),
            "`INCLUDE` adds the row, `EXCLUDE` takes it off.",
          ),
          count: field(Optional(Num), "Number of units."),
          amount: field(Optional(Money), "Amount for one unit."),
          calculated_amount: field(
            Optional(Money),
            "`amount` times `count`. Negative if excluded.",
          ),
        }),
      ),
    ),
    "Per diem rows. Per diem only.",
  ),
};

export const ReimbursementSchema = Schema.Struct(ReimbursementFields)
  .annotate({ description: "Expense, mileage and per diem reimbursements." })
  .pipe(Iceberg.identifier("id"));

export const FinanceCategoryFields = {
  ...Base,
  name: field(Optional(Schema.String), "Category name."),
  active: field(Optional(Schema.Boolean), "Whether the category can be used."),
};

export const FinanceCategorySchema = Schema.Struct({ ...FinanceCategoryFields, readAt })
  .annotate({ description: "Spend categories." })
  .pipe(Iceberg.identifier("id"));

export const FinanceVendorFields = {
  ...Base,
  name: field(Optional(Schema.String), "Vendor name."),
  is_archived: field(Optional(Schema.Boolean), "Whether the vendor is archived."),
};

export const FinanceVendorSchema = Schema.Struct({ ...FinanceVendorFields, readAt })
  .annotate({ description: "Spend vendors." })
  .pipe(Iceberg.identifier("id"));
