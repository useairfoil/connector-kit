import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import {
  customFields,
  deleted,
  field,
  Long,
  Millis,
  Optional,
  readAt,
  UnixTime,
  version,
} from "./shared";

export const TransactionFields = {
  id: field(Schema.String, "Uniquely identifies the transaction."),
  customer_id: field(
    Optional(Schema.String),
    "Identifier of the customer for which this transaction is made.",
  ),
  subscription_id: field(
    Optional(Schema.String),
    "Identifier of the subscription for which this transaction is made.",
  ),
  gateway_account_id: field(
    Optional(Schema.String),
    "The gateway account used for this transaction.",
  ),
  payment_source_id: field(
    Optional(Schema.String),
    "Identifier of the payment source for which this transaction is made.",
  ),
  payment_method: field(Schema.String, "The payment method of this transaction."),
  reference_number: field(Optional(Schema.String), "The reference number for this transaction."),
  gateway: field(Schema.String, "Gateway through which this transaction was done."),
  type: field(Schema.String, "Type of the transaction."),
  date: field(Optional(UnixTime), "Indicates when this transaction occurred."),
  settled_at: field(
    Optional(UnixTime),
    "Indicates the time at which the final status of the transaction has been marked.",
  ),
  exchange_rate: field(Optional(Schema.Finite), "Exchange rate used for base currency conversion."),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) for the transaction."),
  amount: field(Optional(Long), "Amount for this transaction."),
  id_at_gateway: field(
    Optional(Schema.String),
    "The id with which this transaction is referred in gateway.",
  ),
  status: field(Optional(Schema.String), "The status of this transaction."),
  fraud_flag: field(
    Optional(Schema.String),
    "Indicates whether or not the transaction has been identified as fraudulent.",
  ),
  initiator_type: field(Optional(Schema.String), "Marker for on-session payments (3DS)."),
  three_d_secure: field(
    Optional(Schema.Boolean),
    "Indicates whether this transaction has gone through 3DS. Applicable only for 'on-session' payments \\& verifications.If 3DS is not enforced.",
  ),
  authorization_reason: field(Optional(Schema.String), "Type of authorization transaction."),
  error_code: field(
    Optional(Schema.String),
    "Error code received from the payment gateway on failure.",
  ),
  error_text: field(
    Optional(Schema.String),
    "Error message received from the payment gateway on failure.",
  ),
  voided_at: field(
    Optional(UnixTime),
    "Timestamp indicating when the payment was voided or authorization expired at gateway.",
  ),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this transaction was last updated.",
  ),
  fraud_reason: field(
    Optional(Schema.String),
    "Short description why the transaction was marked as fraud/suspicious.",
  ),
  custom_payment_method_id: field(
    Optional(Schema.String),
    "Identifier of the custom payment method of this transaction.",
  ),
  amount_unused: field(
    Optional(Long),
    "This is the part of the amount which has not been invoiced yet and is therefore added to excess_payments for the customer.",
  ),
  masked_card_number: field(
    Optional(Schema.String),
    "The masked card number used for this transaction.",
  ),
  reference_transaction_id: field(
    Optional(Schema.String),
    "This is the id of the offline transaction that is being refunded or reversed.",
  ),
  refunded_txn_id: field(
    Optional(Schema.String),
    "This is the id of the transaction (always of type = payment ) being refunded.",
  ),
  reference_authorization_id: field(
    Optional(Schema.String),
    "This is the id of the transaction (always of type = authorization ) which authorizes the payment being captured.",
  ),
  amount_capturable: field(
    Optional(Long),
    "This is the part of the authorized amount that is yet to be captured.",
  ),
  reversal_transaction_id: field(Optional(Schema.String), "Reversal transaction id."),
  iin: field(Optional(Schema.String), "First 6 digits of the card payment method."),
  last4: field(Optional(Schema.String), "Last 4 digits of the card payment method."),
  merchant_reference_id: field(
    Optional(Schema.String),
    "A unique id used to track this transaction across various systems you integrate with.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this transaction.",
  ),
  payment_method_details: field(
    Optional(Schema.String),
    "Payment method details of the corresponding transaction.",
  ),
  custom_payment_method_name: field(
    Optional(Schema.String),
    "Name of the custom payment method of this transaction.",
  ),
  linked_invoices: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          invoice_id: field(Schema.String, "Identifier for the invoice."),
          applied_amount: field(Long, "The transaction amount applied to this invoice."),
          applied_at: field(UnixTime, "Timestamp at which the transaction is applied."),
          invoice_date: field(Optional(UnixTime), "The date this invoice is issued."),
          invoice_total: field(Optional(Long), "Total amount of the invoice."),
          invoice_status: field(Schema.String, "Current status of this invoice."),
        }),
      ),
    ),
    "Applicable only for 'Payment' transactions.",
  ),
  linked_credit_notes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          cn_id: field(Schema.String, "Identifier for the credit-notes."),
          applied_amount: field(Long, "The transaction amount applied to this invoice."),
          applied_at: field(UnixTime, "Timestamp at which the transaction is applied."),
          cn_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_create_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_date: field(Optional(UnixTime), "The date this credit note is created."),
          cn_total: field(Optional(Long), "Total amount of the credit note."),
          cn_status: field(Schema.String, "The status of this Credit Note."),
          cn_reference_invoice_id: field(Optional(Schema.String), "The invoice number."),
        }),
      ),
    ),
    "Applicable only for 'Refund' transactions.",
  ),
  linked_refunds: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          txn_id: field(Schema.String, "Uniquely identifies the transaction."),
          txn_status: field(Schema.String, "The status of this transaction."),
          txn_date: field(UnixTime, "Indicates when this refund occured."),
          txn_amount: field(Long, "Amount of this refund transaction."),
        }),
      ),
    ),
    "Applicable only for Payment transactions.",
  ),
  linked_payments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Uniquely identifies the transaction."),
          status: field(Optional(Schema.String), "The status of this transaction."),
          amount: field(Optional(Long), "Amount for this transaction."),
          date: field(Optional(UnixTime), "Indicates when this transaction occurred."),
        }),
      ),
    ),
    "The list of payments captured for this authorization transaction.",
  ),
  gateway_metadata: field(
    Optional(
      Schema.Struct({
        acquirer_reference_id: field(Optional(Schema.String), "Acquirer reference id."),
      }),
    ),
    "Gateway metadata.",
  ),
  error_detail: field(
    Optional(
      Schema.Struct({
        request_id: field(
          Optional(Schema.String),
          "This is a unique identifier assigned by the payment gateway.",
        ),
        error_category: field(
          Optional(Schema.String),
          "This parameter categorizes the type of error that occurred for the request.",
        ),
        error_code: field(
          Optional(Schema.String),
          "A gateway-specific code that corresponds to the particular error encountered for the request.",
        ),
        error_message: field(
          Optional(Schema.String),
          "A message provided by the gateway that describes the nature of the error encountered.",
        ),
        decline_code: field(
          Optional(Schema.String),
          "When a transaction is declined, this code is provided by the gateway to specify the reason for the decline.",
        ),
        decline_message: field(
          Optional(Schema.String),
          "This message gives a descriptive explanation of the reason for the transaction's decline.",
        ),
        network_error_code: field(
          Optional(Schema.String),
          "This code represents errors that originate from the payment network (such as Visa, MasterCard, and more).",
        ),
        network_error_message: field(
          Optional(Schema.String),
          "This the network related error message from the gateway.",
        ),
        error_field: field(
          Optional(Schema.String),
          "This parameter indicates which specific data field or attribute in the request caused the error.",
        ),
        recommendation_code: field(
          Optional(Schema.String),
          "After an error has occurred, the gateway or payment network may provide a recommendation code.",
        ),
        recommendation_message: field(
          Optional(Schema.String),
          "This message is intended to provide guidance or suggestions on action or remedy that you can follow to resolve the issue.",
        ),
        processor_error_code: field(
          Optional(Schema.String),
          "This code is provided by the payment processor.",
        ),
        processor_error_message: field(
          Optional(Schema.String),
          "This message describes the specific error that the payment processor encountered.",
        ),
        error_cause_id: field(
          Optional(Schema.String),
          "A Chargebee-defined code that corresponds to the specific error encountered during the request.",
        ),
        processor_advice_code: field(
          Optional(Schema.String),
          "An advice code from the payment gateway or network that indicates how to handle a card decline.",
        ),
      }),
    ),
    "Comprehensive information regarding the error experienced during an unsuccessful or declined transaction.",
  ),
  network_transaction_details: field(
    Optional(
      Schema.Struct({
        network_transaction_id: field(
          Optional(Schema.String),
          "The network transaction identifier returned by the card network or gateway for this transaction.",
        ),
        mastercard_transaction_link_id: field(
          Optional(Schema.String),
          "The Mastercard Transaction Link ID (TLID) returned by the card network or gateway for this transaction.",
        ),
        original_network_transaction_id: field(
          Optional(Schema.String),
          "Applicable for merchant-initiated (MIT) transactions.",
        ),
      }),
    ),
    "Network identifiers associated with this gateway transaction.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const DisputeFields = {
  id: field(Schema.String, "Uniquely identifies the dispute."),
  customer_id: field(Schema.String, "Identifier of the customer whose payment was disputed."),
  transaction_id: field(Schema.String, "Identifier of the transaction that was disputed."),
  gateway_account_id: field(
    Schema.String,
    "Identifier of the gateway account that processed the disputed payment.",
  ),
  id_at_gateway: field(
    Optional(Schema.String),
    "The id with which this dispute is referred in the gateway.",
  ),
  currency_code: field(
    Schema.String,
    "The currency code (ISO 4217 format) of the disputed amount.",
  ),
  amount: field(Long, "The amount under dispute."),
  reason: field(
    Optional(Schema.String),
    "The reason for which the payment was disputed, as reported by the gateway.",
  ),
  status: field(Schema.String, "The current state of the dispute."),
  type: field(Schema.String, "The nature of the dispute raised against the payment."),
  is_partial_dispute: field(
    Schema.Boolean,
    "Indicates that only a part of the transaction amount is under dispute.",
  ),
  created_at: field(UnixTime, "Timestamp indicating when the dispute was created."),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when this dispute was last updated."),
  resource_version: field(Optional(Millis), "Time of the last change."),
};

export const PaymentScheduleFields = {
  id: field(Schema.String, "An auto-generated unique identifier for the payment schedule."),
  scheme_id: field(
    Schema.String,
    "The identifier of the payment_schedule_scheme, used to create the payment schedules.",
  ),
  entity_type: field(
    Schema.String,
    "Specifies the types of entity this payment schedule is based on.",
  ),
  entity_id: field(
    Schema.String,
    "The identifier of the entity this payment schedule is based on.",
  ),
  amount: field(
    Optional(Long),
    "The part of the invoice.amount_due to be distributed across the payment schedules.",
  ),
  created_at: field(UnixTime, "The timestamp at which the payment_schedule was created."),
  updated_at: field(
    Optional(UnixTime),
    "Specifies when these payment schedules are updated recently.",
  ),
  currency_code: field(
    Optional(Schema.String),
    "The currency code (ISO 4217 format) of the transaction amount.",
  ),
  schedule_entries: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(
            Schema.String,
            "An auto-generated unique identifier for the payment schedules.",
          ),
          date: field(UnixTime, "Date at which this payment schedule is scheduled."),
          amount: field(Long, "The remaining amount due on this schedule entry."),
          scheduled_amount: field(Long, "The original installment amount for this schedule entry."),
          status: field(Schema.String, "Defines the status for each payment schedule."),
        }),
      ),
    ),
    "List of schedule entries.",
  ),
  reference_transactions: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          schedule_entry_id: field(
            Schema.String,
            "The identifier of the [schedule_entries[]](/docs/api/payment_schedules/payment_schedule-object#schedule_entries) item this transaction is.",
          ),
          applied_amount: field(
            Optional(Long),
            "The amount of this transaction applied to this schedule entry.",
          ),
          txn_id: field(Schema.String, "Uniquely identifies the transaction."),
          txn_status: field(Optional(Schema.String), "The status of this transaction."),
          txn_date: field(Optional(UnixTime), "Indicates when this transaction occurred."),
          txn_amount: field(Optional(Long), "Total amount of the transaction."),
        }),
      ),
    ),
    "The list of transactions referenced against the schedule entries of this payment schedule, most recent first.",
  ),
  resource_version: version,
};

export const TransactionSchema = Schema.Struct({ ...TransactionFields, _af_deleted: deleted })
  .annotate({ description: "Payments, refunds and authorizations." })
  .pipe(Iceberg.identifier("id"));

export const DisputeSchema = Schema.Struct({ ...DisputeFields, readAt })
  .annotate({ description: "Disputes raised against transactions." })
  .pipe(Iceberg.identifier("id"));

export const PaymentScheduleSchema = Schema.Struct(PaymentScheduleFields)
  .annotate({ description: "Installment plans that split an invoice into payments." })
  .pipe(Iceberg.identifier("id"));
