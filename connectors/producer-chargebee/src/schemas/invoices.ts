import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { customFields, deleted, field, Json, Long, Optional, UnixTime, version } from "./shared";

export const InvoiceFields = {
  id: field(Schema.String, "The invoice number."),
  customer_id: field(Schema.String, "The identifier of the customer this invoice belongs to."),
  payment_owner: field(Optional(Schema.String), "Payment owner of an invoice."),
  subscription_id: field(
    Optional(Schema.String),
    "The identifier of the subscription this invoice belongs to.",
  ),
  recurring: field(
    Schema.Boolean,
    "Boolean indicating whether this invoice belongs to a subscription.",
  ),
  status: field(Schema.String, "Current status of this invoice."),
  date: field(Optional(UnixTime), "The document date displayed on the invoice PDF. By default."),
  due_date: field(Optional(UnixTime), "Due date of the invoice."),
  net_term_days: field(
    Optional(Schema.Int),
    "The number of days from invoice.date until payment for the invoice is due.",
  ),
  po_number: field(Optional(Schema.String), "Purchase Order Number for this invoice."),
  vat_number: field(Optional(Schema.String), "VAT/ Tax registration number of the customer."),
  price_type: field(Schema.String, "The price type of the invoice."),
  exchange_rate: field(
    Optional(Schema.Finite),
    "Exchange rate used for base currency conversion.Note that when converting foreign currency invoices to local currency for VAT purposes.",
  ),
  local_currency_exchange_rate: field(
    Optional(Schema.Finite),
    "This parameter represents the exchange rate as a relative price of the base currency that appears as local currency in invoices and credit.",
  ),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) for the invoice."),
  local_currency_code: field(
    Optional(Schema.String),
    "The currency code (ISO 4217 format) of the place of supply in which VAT needs to be converted and displayed.",
  ),
  tax: field(Long, "Total tax amount for this invoice."),
  sub_total: field(
    Long,
    "The sum of all the line item amounts minus the sum of all line item discounts.",
  ),
  sub_total_in_local_currency: field(
    Optional(Long),
    "Invoice subtotal in the currency of the place of supply.",
  ),
  total: field(
    Optional(Long),
    "Invoiced amount displayed in cents; that is, a decimal point is not present between the whole number and the decimal part.",
  ),
  total_in_local_currency: field(
    Optional(Long),
    "Total invoice amount in the currency of the place of supply.",
  ),
  amount_due: field(Optional(Long), "The unpaid amount that is due on the invoice."),
  amount_adjusted: field(Optional(Long), "Total adjustments made against this invoice."),
  amount_paid: field(Optional(Long), "Payments collected successfully for the invoice."),
  paid_at: field(Optional(UnixTime), "Timestamp indicating the date & time this invoice got paid."),
  write_off_amount: field(Optional(Long), "Amount written off against this invoice."),
  credits_applied: field(Optional(Long), "Total credits applied against this invoice."),
  dunning_status: field(Optional(Schema.String), "Current dunning status of the invoice."),
  next_retry_at: field(
    Optional(UnixTime),
    "Timestamp indicating when will the next attempt to collect payment for this invoice occur.",
  ),
  voided_at: field(
    Optional(UnixTime),
    "Timestamp indicating the date & time this invoice got voided.",
  ),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when this invoice was last updated."),
  line_items_next_offset: field(
    Optional(Schema.String),
    "This attribute is returned only if additional resources are available.",
  ),
  first_invoice: field(
    Optional(Schema.Boolean),
    "Boolean indicating the first invoice raised for the subscription.",
  ),
  new_sales_amount: field(Optional(Long), "The share of the invoice total due to new sales."),
  has_advance_charges: field(
    Optional(Schema.Boolean),
    "Indicates whether an advance charge is present in this invoice.",
  ),
  offline_payment_method: field(Optional(Schema.String), "Offline payment method."),
  term_finalized: field(
    Schema.Boolean,
    "Boolean indicating this invoice line_items terms are finalized or not.",
  ),
  is_gifted: field(Schema.Boolean, "Boolean indicating this invoice is gifted or not."),
  generated_at: field(Optional(UnixTime), "The date when the invoice is finalized."),
  expected_payment_date: field(
    Optional(UnixTime),
    "The date and time at which dunning should resume automatically for the invoice.",
  ),
  amount_to_collect: field(
    Optional(Long),
    "Payments that are yet to be collected for the invoice.",
  ),
  round_off_amount: field(Optional(Long), "Indicates the rounded-off amount."),
  void_reason_code: field(Optional(Schema.String), "Reason code for voiding the invoice."),
  tax_category: field(
    Optional(Schema.String),
    "Specifies the customer's category for the Goods and Services Tax (GST).",
  ),
  vat_number_prefix: field(
    Optional(Schema.String),
    "An overridden value for the first two characters of the full VAT number.",
  ),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this invoice.",
  ),
  brand_id: field(Optional(Schema.String), "The unique ID of the brand this invoice belongs to."),
  exchange_rates: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          currency_code: field(Schema.String, "Target currency for the conversion (ISO 4217)."),
          rate: field(
            Schema.Finite,
            "Exchange rate applied as: 1 currency_code = rate invoice currency.",
          ),
        }),
      ),
    ),
    "List of exchange rates applied when converting invoice amounts to other currencies.",
  ),
  line_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "Uniquely identifies a line_item."),
          subscription_id: field(
            Optional(Schema.String),
            "A unique identifier for the subscription this line item belongs to.",
          ),
          date_from: field(UnixTime, "Start date of this line item."),
          date_to: field(UnixTime, "End date of this line item."),
          unit_amount: field(Long, "Unit amount of the line item."),
          quantity: field(
            Optional(Schema.Int),
            "Quantity of the recurring item represented by this line item.",
          ),
          amount: field(Optional(Long), "Total amount of this line item."),
          pricing_model: field(Optional(Schema.String), "The pricing scheme for this item price."),
          is_taxed: field(Schema.Boolean, "Specifies whether this line item is taxed or not."),
          tax_amount: field(Optional(Long), "The tax amount charged for this item."),
          tax_rate: field(
            Optional(Schema.Finite),
            "Rate of tax used to calculate tax for this lineitem.",
          ),
          unit_amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the unit amount of the line_item.",
          ),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of this line_item.",
          ),
          amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the amount for the line_item, in major units of the currency.",
          ),
          discount_amount: field(Optional(Long), "Total discounts for this line."),
          item_level_discount_amount: field(
            Optional(Long),
            "Line Item-level discounts for this line.",
          ),
          metered: field(
            Optional(Schema.Boolean),
            "Indicates whether the line item is for a metered item.",
          ),
          is_percentage_pricing: field(
            Optional(Schema.Boolean),
            "Indicates whether the line item is percentage-based.",
          ),
          reference_line_item_id: field(
            Optional(Schema.String),
            "The unique identifier of the invoice line item to which this credit note line item is related.",
          ),
          description: field(
            Schema.String,
            "The name of this line item as displayed on the invoice.",
          ),
          entity_description: field(
            Optional(Schema.String),
            "Descriptive text for this line item displayed on the invoice, shown below the line item name.",
          ),
          entity_type: field(
            Schema.String,
            "Specifies the modelled entity this line item is based on.",
          ),
          tax_exempt_reason: field(
            Optional(Schema.String),
            "The reason due to which the line item price/amount is exempted from tax.",
          ),
          entity_id: field(
            Optional(Schema.String),
            "The identifier of the modelled entity this line item is based on.",
          ),
          customer_id: field(
            Optional(Schema.String),
            "A unique identifier for the customer this line item belongs to.",
          ),
          proration_mode: field(Optional(Schema.String), "Proration mode for the line item."),
        }),
      ),
    ),
    "The list of line items for this invoice.",
  ),
  line_item_tiers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(Optional(Schema.String), "Uniquely identifies a line_item."),
          starting_unit: field(Schema.Int, "The lower limit of a range of units for the tier."),
          ending_unit: field(
            Optional(Schema.Int),
            "The upper limit of a range of units for the tier.",
          ),
          quantity_used: field(Schema.Int, "The number of units purchased in a range."),
          unit_amount: field(
            Long,
            "The price of the tier if the charge model is a stairtstep pricing.",
          ),
          starting_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the lowest value of quantity in this tier.",
          ),
          ending_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the highest value of quantity in this tier.",
          ),
          quantity_used_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity purchased from this tier.",
          ),
          unit_amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the per-unit price for the tier when the pricing_model is tiered or volume.",
          ),
          pricing_type: field(Optional(Schema.String), "Pricing type for the tier."),
          package_size: field(
            Optional(Schema.Int),
            "Package size for the tier when pricing type is package.",
          ),
        }),
      ),
    ),
    "The list of tiers applicable for this line item.",
  ),
  line_item_discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Schema.String,
            "The unique id of the line item that this deduction is for.",
          ),
          discount_type: field(
            Schema.String,
            "The type of deduction and the amount to which it is applied.",
          ),
          coupon_id: field(Optional(Schema.String), "Coupon id."),
          entity_id: field(
            Optional(Schema.String),
            "When the deduction is due to a coupon or a discount, then this is the id of the coupon or discount.",
          ),
          discount_amount: field(Long, "The amount deducted."),
        }),
      ),
    ),
    "The list of deduction(s) applied for each line item of this invoice.",
  ),
  line_item_taxes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Optional(Schema.String),
            "The unique reference id of the line item for which the tax is applicable.",
          ),
          tax_name: field(Schema.String, "The name of the tax applied."),
          tax_rate: field(Schema.Finite, "The rate of tax used to calculate tax amount."),
          date_to: field(
            Optional(UnixTime),
            "Indicates the service period end of the tax rate for the line item.",
          ),
          date_from: field(
            Optional(UnixTime),
            "Indicates the service period start of the tax rate for the line item.",
          ),
          prorated_taxable_amount: field(
            Optional(Schema.Finite),
            "Indicates the prorated line item amount in cents.",
          ),
          is_partial_tax_applied: field(
            Optional(Schema.Boolean),
            "Indicates if tax is applied only on a portion of the line item amount.",
          ),
          is_non_compliance_tax: field(
            Optional(Schema.Boolean),
            "Indicates the non-compliance tax that should not be reported to the jurisdiction.",
          ),
          taxable_amount: field(
            Long,
            "Indicates the actual portion of the line item amount that is taxable.",
          ),
          tax_amount: field(Long, "The tax amount."),
          tax_juris_type: field(Optional(Schema.String), "The type of tax jurisdiction."),
          tax_juris_name: field(Optional(Schema.String), "The name of the tax jurisdiction."),
          tax_juris_code: field(Optional(Schema.String), "The tax jurisdiction code."),
          tax_amount_in_local_currency: field(
            Optional(Long),
            "Total tax amount in the currency of the place of supply.",
          ),
          local_currency_code: field(
            Optional(Schema.String),
            "The currency code (ISO 4217 format) of the place of supply in which VAT needs to be converted and displayed.",
          ),
        }),
      ),
    ),
    "The list of taxes applied on line items.",
  ),
  line_item_credits: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          cn_id: field(
            Schema.String,
            "The ID of the credit note from which the credit is applied.",
          ),
          applied_amount: field(Schema.Finite, "The credit amount applied to the line item."),
          line_item_id: field(
            Optional(Schema.String),
            "The unique ID of the line item to which this credit is applied.",
          ),
        }),
      ),
    ),
    "A list of store credits applied to line items.",
  ),
  line_item_addresses: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(Optional(Schema.String), "Line item reference."),
          first_name: field(Optional(Schema.String), "First name of the customer."),
          last_name: field(Optional(Schema.String), "Last name of the customer."),
          email: field(Optional(Schema.String), "Email address of the customer."),
          company: field(Optional(Schema.String), "Name of the company."),
          phone: field(Optional(Schema.String), "Phone number of the customer."),
          line1: field(Optional(Schema.String), "Address line 1."),
          line2: field(Optional(Schema.String), "Address line 2."),
          line3: field(Optional(Schema.String), "Address line 3."),
          city: field(Optional(Schema.String), "Name of the city."),
          state_code: field(
            Optional(Schema.String),
            "The ISO 3166-2 state/province code without the country prefix.",
          ),
          state: field(Optional(Schema.String), "State or Province."),
          country: field(
            Optional(Schema.String),
            "The billing address of the customer, specified as an ISO 3166 alpha-2 code.",
          ),
          zip: field(Optional(Schema.String), "Zip or postal code."),
          validation_status: field(Optional(Schema.String), "The address verification status."),
        }),
      ),
    ),
    "The list of addresses used for tax calculation on line items.",
  ),
  discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          amount: field(Long, "The amount deducted."),
          description: field(Optional(Schema.String), "Description for this deduction."),
          line_item_id: field(
            Optional(Schema.String),
            "The unique id of the line item that this deduction is for.",
          ),
          entity_type: field(
            Schema.String,
            "The type of deduction and the amount to which it is applied.",
          ),
          discount_type: field(
            Optional(Schema.String),
            "The type of discount that is applied to the line item.",
          ),
          entity_id: field(
            Optional(Schema.String),
            "When the deduction is due to a coupon or a discount, then this is the id of the coupon or discount.",
          ),
          coupon_set_code: field(
            Optional(Schema.String),
            "The coupon code, if applicable, used to provide the discount.",
          ),
        }),
      ),
    ),
    "The list of all deductions applied to the invoice.",
  ),
  taxes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(Schema.String, "The name of the tax applied."),
          amount: field(Long, "The tax amount."),
          description: field(Optional(Schema.String), "Description of the tax item."),
        }),
      ),
    ),
    "The list of taxes applied for this invoice.",
  ),
  tax_origin: field(
    Optional(
      Schema.Struct({
        country: field(
          Optional(Schema.String),
          "The country code in (ISO 3166-1 alpha-2 format ) where the tax originated from.",
        ),
        registration_number: field(
          Optional(Schema.String),
          "It represents the tax registration number for the entity used to collect tax.",
        ),
      }),
    ),
    "It represents information about the tax details that are applied to an invoice.",
  ),
  linked_taxes_withheld: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "An auto-generated unique identifier for the tax withheld."),
          amount: field(
            Optional(Long),
            "The amount withheld by the customer as tax from the invoice.",
          ),
          description: field(Optional(Schema.String), "The description for this tax withheld."),
          date: field(Optional(UnixTime), "Date or time associated with the tax withheld."),
          reference_number: field(
            Optional(Schema.String),
            "A unique external reference number for the tax withheld.",
          ),
        }),
      ),
    ),
    "Details of tax_withheld against this invoice.",
  ),
  linked_payments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          txn_id: field(Schema.String, "Uniquely identifies the transaction."),
          applied_amount: field(Long, "The transaction amount applied to this invoice."),
          applied_at: field(UnixTime, "Timestamp at which the transaction is applied."),
          txn_status: field(Optional(Schema.String), "The status of this transaction."),
          txn_date: field(Optional(UnixTime), "Indicates when this transaction occurred."),
          txn_amount: field(Optional(Long), "Total amount of the transaction."),
        }),
      ),
    ),
    "The list of transactions for this invoice.",
  ),
  reference_transactions: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          applied_amount: field(
            Long,
            "The amount from the transaction that was applied to the invoice.",
          ),
          applied_at: field(
            UnixTime,
            "The time when the transaction was applied to the invoice, in seconds since the Unix epoch.",
          ),
          txn_id: field(Schema.String, "The unique identifier for the transaction."),
          txn_status: field(Optional(Schema.String), "The status of the transaction."),
          txn_date: field(
            Optional(UnixTime),
            "The time when the transaction occurred, in seconds since the Unix epoch.",
          ),
          txn_amount: field(Optional(Long), "The total amount of the transaction."),
          txn_type: field(Schema.String, "The type of transaction."),
          amount_capturable: field(
            Optional(Long),
            "This is the part of the authorized amount that is yet to be captured.",
          ),
          authorization_reason: field(
            Optional(Schema.String),
            "Type of reason for the authorization transaction.",
          ),
        }),
      ),
    ),
    "A list of up to 20 transactions for this invoice.",
  ),
  dunning_attempts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          attempt: field(Schema.Int, "Dunning attempt number."),
          transaction_id: field(Optional(Schema.String), "Transaction associated with attempt."),
          dunning_type: field(Schema.String, "Types of dunning."),
          created_at: field(Optional(UnixTime), "Timestamp at which the attempt was made."),
          txn_status: field(Optional(Schema.String), "The status of this transaction."),
          txn_amount: field(Optional(Long), "Total amount of the transaction."),
          retry_engine: field(
            Optional(Schema.String),
            "The payment retry system used for this dunning attempt.",
          ),
        }),
      ),
    ),
    "The list of dunning_attempts for this invoice.",
  ),
  applied_credits: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          cn_id: field(Schema.String, "Credit applied on the credit note ID."),
          applied_amount: field(Long, "Total credit amount applied to this invoice."),
          applied_at: field(
            UnixTime,
            "Timestamp when the credit amount was applied to this invoice.",
          ),
          cn_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_create_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_date: field(
            Optional(UnixTime),
            "Indicates the date at which this credit note is created.",
          ),
          cn_status: field(Schema.String, "Credit note status."),
          tax_application: field(
            Optional(Schema.String),
            "Specifies how tax is handled for credits applied to this invoice.",
          ),
        }),
      ),
    ),
    "Refundable Credits applied on this invoice.",
  ),
  adjustment_credit_notes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          cn_id: field(Schema.String, "Credit-note id."),
          cn_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_create_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_date: field(
            Optional(UnixTime),
            "Indicates the date at which this credit note is created.",
          ),
          cn_total: field(Optional(Long), "Total amount of the credit note."),
          cn_status: field(Schema.String, "Credit note status."),
        }),
      ),
    ),
    "Adjustments created for this invoice.",
  ),
  issued_credit_notes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          cn_id: field(Schema.String, "Credit-note id."),
          cn_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_create_reason_code: field(Optional(Schema.String), "Credit note reason code."),
          cn_date: field(
            Optional(UnixTime),
            "Indicates the date at which this credit note is created.",
          ),
          cn_total: field(Optional(Long), "Total amount of the credit note."),
          cn_status: field(Schema.String, "Credit note status."),
        }),
      ),
    ),
    "Credit notes issued for this invoice.",
  ),
  linked_orders: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Uniquely identifies the order."),
          document_number: field(Optional(Schema.String), "The order's serial number."),
          status: field(Optional(Schema.String), "The status of this order."),
          order_type: field(Optional(Schema.String), "Order type."),
          reference_id: field(
            Optional(Schema.String),
            "Reference id can be used to map the orders in the shipping/order management application to the orders in ChargeBee.",
          ),
          fulfillment_status: field(
            Optional(Schema.String),
            "The fulfillment status of an order as reflected in the shipping/order management application.",
          ),
          batch_id: field(Optional(Schema.String), "Unique id to identify a group of orders."),
          created_at: field(UnixTime, "The time at which the order was created."),
        }),
      ),
    ),
    "The list of orders for this invoice.",
  ),
  notes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          note: field(Schema.String, "Actual note."),
          entity_id: field(Optional(Schema.String), "Unique identifier of the entity."),
          entity_type: field(Optional(Schema.String), "Type of entity to which the note belongs."),
        }),
      ),
    ),
    "The list of notes that appear on the invoice PDF sent to the customer.",
  ),
  shipping_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the contact."),
        last_name: field(Optional(Schema.String), "The last name of the contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "The state/province name."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Shipping address for the invoice.",
  ),
  billing_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the billing contact."),
        last_name: field(Optional(Schema.String), "The last name of the billing contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "State or Province."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Billing address for the invoice.",
  ),
  statement_descriptor: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Uniquely identifies a statement_descriptor."),
        descriptor: field(Optional(Schema.String), "Payment descriptor text."),
      }),
    ),
    "Statement descriptor for the invoice.",
  ),
  einvoice: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "The unique id for the e-invoice."),
        reference_id: field(
          Optional(Schema.String),
          "Identifier returned by the connected e-invoicing provider for this submission (for example, a document submission id).",
        ),
        reference_number: field(
          Optional(Schema.String),
          "This attribute is used to populate the unique reference number assigned to an invoice on the Invoice Registration Portal (IRP) network.",
        ),
        status: field(Schema.String, "The status of processing the e-invoice."),
        message: field(
          Optional(Schema.String),
          "Detailed information about the status of the e-invoice.",
        ),
        provider_references: field(
          Optional(Json),
          "List of key-value pairs from the e-invoicing provider (e.g.",
        ),
      }),
    ),
    "An e-invoice or electronic invoice is a structured representation of an invoice that is interoperable between computerized invoicing systems.",
  ),
  site_details_at_creation: field(
    Optional(
      Schema.Struct({
        timezone: field(
          Optional(Schema.String),
          "It represents the timezone of the site at the time of entity creation.",
        ),
        organization_address: field(
          Optional(Json),
          "It represents the address configured for the site during entity creation.",
        ),
      }),
    ),
    "It contains site-specific information, including timezone and organisational address.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const CreditNoteFields = {
  id: field(Schema.String, "Credit-note id."),
  customer_id: field(Schema.String, "The identifier of the customer this credit note belongs to."),
  subscription_id: field(
    Optional(Schema.String),
    "The identifier of the subscription this Credit Note belongs to.",
  ),
  reference_invoice_id: field(
    Optional(Schema.String),
    "The identifier of the invoice against which this Credit Note is issued.",
  ),
  type: field(Schema.String, "The credit note type."),
  reason_code: field(Optional(Schema.String), "The reason for issuing this credit note."),
  status: field(Schema.String, "The credit note status."),
  vat_number: field(
    Optional(Schema.String),
    "VAT number of the customer for whom this credit note is raised.",
  ),
  date: field(Optional(UnixTime), "The date the credit note is issued."),
  price_type: field(Schema.String, "The price type of the credit note."),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) for the credit note."),
  total: field(Optional(Long), "Credit Note amount in cents."),
  amount_allocated: field(Optional(Long), "The amount allocated to invoices from the credit note."),
  amount_refunded: field(Optional(Long), "The refunds issued from this credit note."),
  amount_available: field(Optional(Long), "The yet to be used credits of this credit note."),
  refunded_at: field(Optional(UnixTime), "The time this credit note gets fully used."),
  voided_at: field(
    Optional(UnixTime),
    "Timestamp indicating the date and time this credit note gets voided.",
  ),
  generated_at: field(Optional(UnixTime), "The date/time when the credit note was raised."),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this credit note was last updated.",
  ),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  line_items_next_offset: field(
    Optional(Schema.String),
    "This attribute is returned only if additional resources are available.",
  ),
  sub_total: field(Long, "The Credit Note sub-total."),
  sub_total_in_local_currency: field(
    Optional(Long),
    "Invoice subtotal in the currency of the place of supply.",
  ),
  total_in_local_currency: field(
    Optional(Long),
    "Total invoice amount in the currency of the place of supply.",
  ),
  local_currency_code: field(
    Optional(Schema.String),
    "The currency code (ISO 4217 format) of the place of supply in which VAT needs to be converted and displayed.",
  ),
  round_off_amount: field(Optional(Long), "Indicates the rounded-off amount."),
  fractional_correction: field(Optional(Long), "Indicates the fractional correction amount."),
  notes: field(
    Optional(Schema.Array(Schema.String)),
    "The list of notes attached to this credit note.",
  ),
  tax_category: field(
    Optional(Schema.String),
    "Specifies the customer's category for the Goods and Services Tax (GST).",
  ),
  local_currency_exchange_rate: field(
    Optional(Schema.Finite),
    "This parameter represents the exchange rate as a relative price of the base currency that appears as local currency in invoices and credit.",
  ),
  create_reason_code: field(Optional(Schema.String), "Reason code for creating the credit note."),
  vat_number_prefix: field(
    Optional(Schema.String),
    "An overridden value for the first two characters of the full VAT number.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this credit_note.",
  ),
  brand_id: field(
    Optional(Schema.String),
    "The unique ID of the brand this credit note belongs to.",
  ),
  line_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "Uniquely identifies a line_item."),
          subscription_id: field(
            Optional(Schema.String),
            "A unique identifier for the subscription this line item belongs to.",
          ),
          date_from: field(UnixTime, "Start date of this line item."),
          date_to: field(UnixTime, "End date of this line item."),
          unit_amount: field(Long, "Unit amount of the line item."),
          quantity: field(
            Optional(Schema.Int),
            "Quantity of the recurring item which is represented by this line item.",
          ),
          amount: field(Optional(Long), "Total amount of this line item."),
          pricing_model: field(Optional(Schema.String), "The pricing scheme for this item price."),
          is_taxed: field(Schema.Boolean, "Specifies whether this line item is taxed or not."),
          tax_amount: field(Optional(Long), "The tax amount charged for this item."),
          tax_rate: field(
            Optional(Schema.Finite),
            "Rate of tax used to calculate tax for this lineitem.",
          ),
          unit_amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the unit amount of the line_item.",
          ),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of this line_item.",
          ),
          amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the amount for the line_item, in major units of the currency.",
          ),
          discount_amount: field(Optional(Long), "Total discounts for this line."),
          item_level_discount_amount: field(
            Optional(Long),
            "Line Item-level discounts for this line.",
          ),
          metered: field(
            Optional(Schema.Boolean),
            "Indicates whether the line item is for a metered item.",
          ),
          is_percentage_pricing: field(
            Optional(Schema.Boolean),
            "Indicates whether the line item is percentage-based.",
          ),
          reference_line_item_id: field(Optional(Schema.String), "Invoice Reference Line Item ID."),
          description: field(Schema.String, "Detailed description about this line item."),
          entity_description: field(
            Optional(Schema.String),
            "Detailed description about this item.",
          ),
          entity_type: field(
            Schema.String,
            "Specifies the modelled entity this line item is based on.",
          ),
          tax_exempt_reason: field(
            Optional(Schema.String),
            "The reason due to which the line item price/amount is exempted from tax.",
          ),
          entity_id: field(
            Optional(Schema.String),
            "The identifier of the modelled entity this line item is based on.",
          ),
          customer_id: field(
            Optional(Schema.String),
            "A unique identifier for the customer this line item belongs to.",
          ),
          proration_mode: field(Optional(Schema.String), "Proration mode for the line item."),
        }),
      ),
    ),
    "The line items of this credit note.",
  ),
  line_item_tiers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(Optional(Schema.String), "Uniquely identifies a line_item."),
          starting_unit: field(Schema.Int, "The lower limit of a range of units for the tier."),
          ending_unit: field(
            Optional(Schema.Int),
            "The upper limit of a range of units for the tier.",
          ),
          quantity_used: field(Schema.Int, "The number of units purchased in a range."),
          unit_amount: field(
            Long,
            "The price of the tier if the charge model is a stairtstep pricing.",
          ),
          starting_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the lowest value of quantity in this tier.",
          ),
          ending_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the highest value of quantity in this tier.",
          ),
          quantity_used_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity purchased from this tier.",
          ),
          unit_amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the per-unit price for the tier when the pricing_model is tiered or volume.",
          ),
          pricing_type: field(Optional(Schema.String), "Pricing type for the tier."),
          package_size: field(
            Optional(Schema.Int),
            "Package size for the tier when pricing type is package.",
          ),
        }),
      ),
    ),
    "The list of tiers applicable for this line item.",
  ),
  line_item_discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Schema.String,
            "The unique id of the line item that this deduction is for.",
          ),
          discount_type: field(
            Schema.String,
            "The type of deduction and the amount to which it is applied.",
          ),
          coupon_id: field(Optional(Schema.String), "Coupon id."),
          entity_id: field(
            Optional(Schema.String),
            "When the deduction is due to a coupon or a discount, then this is the id of the coupon or discount.",
          ),
          discount_amount: field(Long, "The amount deducted."),
        }),
      ),
    ),
    "The list of discount(s) applied for each line item of this credit note.",
  ),
  line_item_taxes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Optional(Schema.String),
            "The unique reference id of the line item for which the tax is applicable.",
          ),
          tax_name: field(Schema.String, "The name of the tax applied."),
          tax_rate: field(Schema.Finite, "The rate of tax used to calculate tax amount."),
          date_to: field(
            Optional(UnixTime),
            "Indicates the service period end of the tax rate for the line item.",
          ),
          date_from: field(
            Optional(UnixTime),
            "Indicates the service period start of the tax rate for the line item.",
          ),
          prorated_taxable_amount: field(
            Optional(Schema.Finite),
            "Indicates the prorated line item amount in cents.",
          ),
          is_partial_tax_applied: field(
            Optional(Schema.Boolean),
            "Indicates if tax is applied only on a portion of the line item amount.",
          ),
          is_non_compliance_tax: field(
            Optional(Schema.Boolean),
            "Indicates the non-compliance tax that should not be reported to the jurisdiction.",
          ),
          taxable_amount: field(
            Long,
            "Indicates the actual portion of the line item amount that is taxable.",
          ),
          tax_amount: field(Long, "The tax amount."),
          tax_juris_type: field(Optional(Schema.String), "The type of tax jurisdiction."),
          tax_juris_name: field(Optional(Schema.String), "The name of the tax jurisdiction."),
          tax_juris_code: field(Optional(Schema.String), "The tax jurisdiction code."),
          tax_amount_in_local_currency: field(
            Optional(Long),
            "Total tax amount in the currency of the place of supply.",
          ),
          local_currency_code: field(
            Optional(Schema.String),
            "The currency code (ISO 4217 format) of the place of supply in which VAT needs to be converted and displayed.",
          ),
        }),
      ),
    ),
    "The list of taxes applied on line items.",
  ),
  line_item_addresses: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(Optional(Schema.String), "Line item reference."),
          first_name: field(Optional(Schema.String), "First name of the customer."),
          last_name: field(Optional(Schema.String), "Last name of the customer."),
          email: field(Optional(Schema.String), "Email address of the customer."),
          company: field(Optional(Schema.String), "Name of the company."),
          phone: field(Optional(Schema.String), "Phone number of the customer."),
          line1: field(Optional(Schema.String), "Address line 1."),
          line2: field(Optional(Schema.String), "Address line 2."),
          line3: field(Optional(Schema.String), "Address line 3."),
          city: field(Optional(Schema.String), "Name of the city."),
          state_code: field(
            Optional(Schema.String),
            "The ISO 3166-2 state/province code without the country prefix.",
          ),
          state: field(Optional(Schema.String), "State or Province."),
          country: field(
            Optional(Schema.String),
            "The billing address of the customer, specified as an ISO 3166 alpha-2 code.",
          ),
          zip: field(Optional(Schema.String), "Zip or postal code."),
          validation_status: field(Optional(Schema.String), "The address verification status."),
        }),
      ),
    ),
    "The list of addresses used for tax calculation on line items.",
  ),
  discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          amount: field(Long, "The amount deducted."),
          description: field(Optional(Schema.String), "Description for this deduction."),
          line_item_id: field(
            Optional(Schema.String),
            "The unique id of the line item that this deduction is for.",
          ),
          entity_type: field(
            Schema.String,
            "The type of deduction and the amount to which it is applied.",
          ),
          discount_type: field(
            Optional(Schema.String),
            "The type of discount that is applied to the line item.",
          ),
          entity_id: field(
            Optional(Schema.String),
            "When the deduction is due to a coupon or a discount, then this is the id of the coupon or discount.",
          ),
          coupon_set_code: field(
            Optional(Schema.String),
            "The coupon code, if applicable, used to provide the discount.",
          ),
        }),
      ),
    ),
    "The list of discounts applied to this credit note.",
  ),
  taxes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(Schema.String, "The name of the tax applied."),
          amount: field(Long, "The tax amount."),
          description: field(Optional(Schema.String), "Description of the tax item."),
        }),
      ),
    ),
    "The tax-lines of this credit note.",
  ),
  tax_origin: field(
    Optional(
      Schema.Struct({
        country: field(
          Optional(Schema.String),
          "The country code in (ISO 3166-1 alpha-2 format ) where the tax originated from.",
        ),
        registration_number: field(
          Optional(Schema.String),
          "It represents the tax registration number for the entity used to collect tax.",
        ),
      }),
    ),
    "Contains information about the tax details which is applied on the invoice.",
  ),
  linked_refunds: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          txn_id: field(Schema.String, "Uniquely identifies the transaction."),
          applied_amount: field(Long, "The transaction amount applied to this invoice."),
          applied_at: field(UnixTime, "Time when the transaction amount applied to this invoice."),
          txn_status: field(Optional(Schema.String), "The status of this transaction."),
          txn_date: field(Optional(UnixTime), "Indicates when this transaction occurred."),
          txn_amount: field(Optional(Long), "Total amount of the transaction."),
          refund_reason_code: field(Optional(Schema.String), "Reason code for the refund."),
        }),
      ),
    ),
    "Payment Refunds issued from this credit note.",
  ),
  linked_tax_withheld_refunds: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "An auto-generated unique identifier for the tax withheld."),
          amount: field(
            Optional(Long),
            "The amount withheld by the customer as tax from the invoice.",
          ),
          description: field(Optional(Schema.String), "The description for this tax withheld."),
          date: field(Optional(UnixTime), "Date or time associated with the tax withheld."),
          reference_number: field(
            Optional(Schema.String),
            "A unique external reference number for the tax withheld.",
          ),
        }),
      ),
    ),
    "The details of refunds recorded against the invoice.linked_taxes_withheld component of the invoice associated with this credit_note.",
  ),
  allocations: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          invoice_id: field(Schema.String, "Unique identifier of the invoice."),
          allocated_amount: field(Long, "Amount of this refund transaction."),
          allocated_at: field(UnixTime, "Indicates when this refund occured."),
          invoice_date: field(Optional(UnixTime), "Closing date of the invoice."),
          invoice_status: field(Schema.String, "Current status of the invoice."),
          tax_application: field(
            Optional(Schema.String),
            "Specifies how tax is handled for invoice allocations made from this credit note.",
          ),
        }),
      ),
    ),
    "Invoice allocations made from this credit note.",
  ),
  exchange_rates: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          currency_code: field(Schema.String, "Target currency for the conversion (ISO 4217)."),
          rate: field(
            Schema.Finite,
            "Exchange rate applied as: 1 currency_code = rate credit note currency.",
          ),
        }),
      ),
    ),
    "List of exchange rates applied when converting credit note amounts to other currencies.",
  ),
  shipping_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the contact."),
        last_name: field(Optional(Schema.String), "The last name of the contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "The state/province name."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Shipping address for the credit note.",
  ),
  billing_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the billing contact."),
        last_name: field(Optional(Schema.String), "The last name of the billing contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "State or Province."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Billing address for the credit note.",
  ),
  einvoice: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "The unique id for the e-invoice."),
        reference_id: field(
          Optional(Schema.String),
          "Identifier returned by the connected e-invoicing provider for this submission (for example, a document submission id).",
        ),
        reference_number: field(
          Optional(Schema.String),
          "This attribute is used to populate the unique reference number assigned to an invoice on the Invoice Registration Portal (IRP) network.",
        ),
        status: field(Schema.String, "The status of processing the e-invoice."),
        message: field(
          Optional(Schema.String),
          "Detailed information about the status of the e-invoice.",
        ),
        provider_references: field(
          Optional(Json),
          "List of key-value pairs from the e-invoicing provider (e.g.",
        ),
      }),
    ),
    "An e-invoice or electronic invoice is a structured representation of an invoice that is interoperable between computerized invoicing systems.",
  ),
  site_details_at_creation: field(
    Optional(
      Schema.Struct({
        timezone: field(
          Optional(Schema.String),
          "It represents the timezone of the site at the time of entity creation.",
        ),
        organization_address: field(
          Optional(Json),
          "It represents the address configured for the site during entity creation.",
        ),
      }),
    ),
    "It contains site-specific information, including timezone and organisational address.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const EinvoiceFields = {
  id: field(Schema.String, "The unique id for the e-invoice."),
  entity_type: field(Schema.String, "The type of the parent document this e-invoice belongs to."),
  entity_id: field(
    Schema.String,
    "The unique id of the parent document this e-invoice belongs to.",
  ),
  reference_id: field(
    Optional(Schema.String),
    "Identifier returned by the connected e-invoicing provider for this submission (for example, a document submission id).",
  ),
  reference_number: field(
    Optional(Schema.String),
    "This attribute is used to populate the unique reference number assigned to an invoice on the Invoice Registration Portal (IRP) network.",
  ),
  status: field(Schema.String, "The status of processing the e-invoice."),
  message: field(
    Optional(Schema.String),
    "Detailed information about the status of the e-invoice.",
  ),
  created_at: field(UnixTime, "Timestamp indicating when this e-invoice resource was created."),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this e-invoice was last updated.",
  ),
  provider_references: field(
    Optional(Json),
    "List of key-value pairs from the e-invoicing provider (for example, a Receipt Message ID).",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this e-invoice.",
  ),
  artifacts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          artifact_type: field(
            Schema.String,
            "Type of artifact that is sent as e-invoice from Chargebee or received as a result of processing the primary e-invoice.",
          ),
          direction: field(Schema.String, "Indicates whether the artifact was sent or received."),
          status: field(Schema.String, "Processing or business status of the artifact."),
          code: field(
            Optional(Schema.String),
            "The code associated with the artifact corresponds to its relation to the primary e-invoice.",
          ),
          external_artifact_id: field(
            Optional(Schema.String),
            "The id of the artifact received from the external e-invoicing provider/platform when sent as e-invoice.",
          ),
          created_at: field(UnixTime, "Timestamp indicating when this artifact was created."),
          resource_version: field(Optional(Long), "Version number of this resource."),
          updated_at: field(
            Optional(UnixTime),
            "Timestamp indicating when this artifact was last updated.",
          ),
          deleted: field(Schema.Boolean, "Indicates that this resource has been deleted."),
        }),
      ),
    ),
    "List of e-invoice artifacts related to this e-invoice (for example application responses).",
  ),
  resource_version: version,
};

export const QuoteFields = {
  id: field(Schema.String, "The quote number."),
  name: field(Optional(Schema.String), "The quote name will be used as the pdf name of the quote."),
  po_number: field(Optional(Schema.String), "Purchase Order Number."),
  customer_id: field(Schema.String, "The identifier of the customer this quote belongs to."),
  subscription_id: field(
    Optional(Schema.String),
    "The identifier of the subscription this quote belongs to.",
  ),
  invoice_id: field(
    Optional(Schema.String),
    "The identifier of the invoice generated while converting this quote.",
  ),
  status: field(Schema.String, "Current status of this quote."),
  operation_type: field(Schema.String, "Operation Type."),
  vat_number: field(Optional(Schema.String), "VAT/ Tax registration number of the customer."),
  price_type: field(Schema.String, "The price type of the quote."),
  valid_till: field(UnixTime, "Quote will be valid till this date."),
  date: field(UnixTime, "Creation date of the quote."),
  total_payable: field(Optional(Long), "Total contract value."),
  charge_on_acceptance: field(Optional(Long), "Charge on acceptance."),
  sub_total: field(Long, "Subtotal (in cents) of the first quote line group."),
  total: field(Optional(Long), "Total (in cents) of the first quote line group."),
  credits_applied: field(
    Optional(Long),
    "Credits applied (in cents) for the first quote line group.",
  ),
  amount_paid: field(
    Optional(Long),
    "Existing outstanding payments (in cents) if any, applied to the first quote line group.",
  ),
  amount_due: field(Optional(Long), "Amount due (in cents) for the first quote line group."),
  version: field(Optional(Schema.Int), "Version of the quote."),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when this quote was last updated."),
  vat_number_prefix: field(
    Optional(Schema.String),
    "An overridden value for the first two characters of the full VAT number.",
  ),
  tax_category: field(
    Optional(Schema.String),
    "Specifies the customer's category for the Goods and Services Tax (GST).",
  ),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) of the quote."),
  notes: field(Optional(Json), "List of notes associated with this quotes."),
  contract_term_start: field(Optional(UnixTime), "Specifies the contract term's start date."),
  contract_term_end: field(Optional(UnixTime), "Specifies the contract term's end date."),
  contract_term_termination_fee: field(
    Optional(Long),
    "Specifies the charge to be applied for terminating the contract term.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this quote.",
  ),
  total_contract_value: field(Optional(Long), "The total contract value of the quote."),
  total_discount: field(
    Optional(Long),
    "The total discount value of the quote for the contract period.",
  ),
  has_entitlements: field(
    Optional(Schema.Boolean),
    "Indicates whether this quote has entitlement records associated with it.",
  ),
  line_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "Uniquely identifies a line_item."),
          subscription_id: field(
            Optional(Schema.String),
            "A unique identifier for the subscription this line item belongs to.",
          ),
          date_from: field(UnixTime, "Start date of this line item."),
          date_to: field(UnixTime, "End date of this line item."),
          unit_amount: field(Long, "Unit amount of the line item."),
          quantity: field(
            Optional(Schema.Int),
            "Quantity of the recurring item which is represented by this line item.",
          ),
          amount: field(Optional(Long), "Total amount of this line item."),
          pricing_model: field(Optional(Schema.String), "The pricing scheme for this item price."),
          is_taxed: field(Schema.Boolean, "Specifies whether this line item is taxed or not."),
          tax_amount: field(Optional(Long), "The tax amount charged for this item."),
          tax_rate: field(
            Optional(Schema.Finite),
            "Rate of tax used to calculate tax for this lineitem.",
          ),
          unit_amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the unit amount of the line_item.",
          ),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of this line_item.",
          ),
          amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the amount for the line_item, in major units of the currency.",
          ),
          discount_amount: field(Optional(Long), "Total discounts for this line."),
          item_level_discount_amount: field(
            Optional(Long),
            "Line Item-level discounts for this line.",
          ),
          metered: field(
            Optional(Schema.Boolean),
            "Indicates whether the line item is for a metered item.If true, the item is metered; otherwise, it is non-metered.",
          ),
          is_percentage_pricing: field(
            Optional(Schema.Boolean),
            "Indicates whether the line item is percentage-based.",
          ),
          reference_line_item_id: field(Optional(Schema.String), "Invoice Reference Line Item ID."),
          description: field(Schema.String, "Detailed description about this line item."),
          entity_description: field(
            Optional(Schema.String),
            "Detailed description about this item.",
          ),
          entity_type: field(
            Schema.String,
            "Specifies the modelled entity this line item is based on.",
          ),
          tax_exempt_reason: field(
            Optional(Schema.String),
            "The reason due to which the line item price/amount is exempted from tax.",
          ),
          entity_id: field(
            Optional(Schema.String),
            "The identifier of the modelled entity this line item is based on.",
          ),
          customer_id: field(
            Optional(Schema.String),
            "A unique identifier for the customer this line item belongs to.",
          ),
          proration_mode: field(Optional(Schema.String), "Proration mode."),
        }),
      ),
    ),
    "The list of line items for this quote.",
  ),
  line_item_tiers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(Optional(Schema.String), "Uniquely identifies a line_item."),
          starting_unit: field(Schema.Int, "The lower limit of a range of units for the tier."),
          ending_unit: field(
            Optional(Schema.Int),
            "The upper limit of a range of units for the tier.",
          ),
          quantity_used: field(Schema.Int, "The number of units purchased in a range."),
          unit_amount: field(
            Long,
            "The price of the tier if the charge model is a stairtstep pricing.",
          ),
          starting_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the lowest value of quantity in this tier.",
          ),
          ending_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the highest value of quantity in this tier.",
          ),
          quantity_used_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity purchased from this tier.",
          ),
          unit_amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the per-unit price for the tier when the pricing_model is tiered or volume.",
          ),
          pricing_type: field(Optional(Schema.String), "Pricing type for the tier."),
          package_size: field(
            Optional(Schema.Int),
            "Package size for the tier when pricing type is package.",
          ),
        }),
      ),
    ),
    "The list of tiers applicable for the various line items in this quote.",
  ),
  line_item_discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Schema.String,
            "The unique id of the line item that this deduction is for.",
          ),
          discount_type: field(
            Schema.String,
            "The type of deduction and the amount to which it is applied.",
          ),
          coupon_id: field(Optional(Schema.String), "Coupon id."),
          entity_id: field(
            Optional(Schema.String),
            "When the deduction is due to a coupon or a discount, then this is the id of the coupon or discount.",
          ),
          discount_amount: field(Long, "The amount deducted."),
        }),
      ),
    ),
    "The list of deductions applied for each line item of this quote.",
  ),
  line_item_taxes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Optional(Schema.String),
            "The unique reference id of the line item for which the tax is applicable.",
          ),
          tax_name: field(Schema.String, "The name of the tax applied."),
          tax_rate: field(Schema.Finite, "The rate of tax used to calculate tax amount."),
          date_to: field(
            Optional(UnixTime),
            "Indicates the service period end of the tax rate for the line item.",
          ),
          date_from: field(
            Optional(UnixTime),
            "Indicates the service period start of the tax rate for the line item.",
          ),
          prorated_taxable_amount: field(
            Optional(Schema.Finite),
            "Indicates the prorated line item amount in cents.",
          ),
          is_partial_tax_applied: field(
            Optional(Schema.Boolean),
            "Indicates if tax is applied only on a portion of the line item amount.",
          ),
          is_non_compliance_tax: field(
            Optional(Schema.Boolean),
            "Indicates the non-compliance tax that should not be reported to the jurisdiction.",
          ),
          taxable_amount: field(
            Long,
            "Indicates the actual portion of the line item amount that is taxable.",
          ),
          tax_amount: field(Long, "The tax amount."),
          tax_juris_type: field(Optional(Schema.String), "The type of tax jurisdiction."),
          tax_juris_name: field(Optional(Schema.String), "The name of the tax jurisdiction."),
          tax_juris_code: field(Optional(Schema.String), "The tax jurisdiction code."),
          tax_amount_in_local_currency: field(
            Optional(Long),
            "Total tax amount in the currency of the place of supply.",
          ),
          local_currency_code: field(
            Optional(Schema.String),
            "The currency code (ISO 4217 format) of the place of supply in which VAT needs to be converted and displayed.",
          ),
        }),
      ),
    ),
    "The list of taxes applied on the line items of this quote.",
  ),
  discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          amount: field(Long, "The amount deducted."),
          description: field(Optional(Schema.String), "Description for this deduction."),
          line_item_id: field(
            Optional(Schema.String),
            "The unique id of the line item that this deduction is for.",
          ),
          entity_type: field(
            Schema.String,
            "The type of deduction and the amount to which it is applied.",
          ),
          discount_type: field(
            Optional(Schema.String),
            "The type of discount that is applied to the line item.",
          ),
          entity_id: field(
            Optional(Schema.String),
            "When the deduction is due to a coupon or a discount, then this is the id of the coupon or discount.",
          ),
          coupon_set_code: field(
            Optional(Schema.String),
            "The coupon code, if applicable, used to provide the discount.",
          ),
        }),
      ),
    ),
    "The list of all deductions applied to the quote.",
  ),
  taxes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(Schema.String, "The name of the tax applied."),
          amount: field(Long, "The tax amount."),
          description: field(Optional(Schema.String), "Description of the tax item."),
        }),
      ),
    ),
    "The list of taxes applicable for this quote.",
  ),
  shipping_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the contact."),
        last_name: field(Optional(Schema.String), "The last name of the contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "The state/province name."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Shipping address for the quote.",
  ),
  billing_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the billing contact."),
        last_name: field(Optional(Schema.String), "The last name of the billing contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "State or Province."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Billing address for the quote.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const OrderFields = {
  id: field(Schema.String, "Uniquely identifies the order."),
  document_number: field(Optional(Schema.String), "The order's serial number."),
  invoice_id: field(
    Optional(Schema.String),
    "The invoice number which acts as an identifier for invoice and is generated sequentially.",
  ),
  subscription_id: field(
    Optional(Schema.String),
    "The subscription for which the order is created.",
  ),
  customer_id: field(Optional(Schema.String), "The customer for which the order is created."),
  status: field(Optional(Schema.String), "The status of this order."),
  cancellation_reason: field(Optional(Schema.String), "Cancellation reason."),
  payment_status: field(Optional(Schema.String), "The payment status of the order."),
  order_type: field(Optional(Schema.String), "Order type."),
  price_type: field(Schema.String, "The price type of the order."),
  reference_id: field(
    Optional(Schema.String),
    "Reference id can be used to map the orders in the shipping/order management application to the orders in ChargeBee.",
  ),
  fulfillment_status: field(
    Optional(Schema.String),
    "The fulfillment status of an order as reflected in the shipping/order management application.",
  ),
  order_date: field(
    Optional(UnixTime),
    "The date on which the order will start getting processed.",
  ),
  shipping_date: field(
    Optional(UnixTime),
    "This is the date on which the order will be delivered to the customer.",
  ),
  note: field(Optional(Schema.String), "The custom note for the order."),
  tracking_id: field(Optional(Schema.String), "The tracking id of the order."),
  tracking_url: field(Optional(Schema.String), "The tracking url of the order."),
  batch_id: field(Optional(Schema.String), "Unique id to identify a group of orders."),
  created_by: field(
    Optional(Schema.String),
    "The source (or the user) from where the order has been created.",
  ),
  shipment_carrier: field(Optional(Schema.String), "Shipment carrier."),
  invoice_round_off_amount: field(
    Optional(Long),
    "The total round off taken from the invoice level.",
  ),
  tax: field(Optional(Long), "The total tax for the order."),
  amount_paid: field(Optional(Long), "Total amount paid for the order."),
  amount_adjusted: field(Optional(Long), "Total amount adjusted for the order."),
  refundable_credits_issued: field(
    Optional(Long),
    "The total amount issued as credits on behalf of this order.",
  ),
  refundable_credits: field(
    Optional(Long),
    "The total amount that can be issued as credits for this order.",
  ),
  rounding_adjustement: field(Optional(Long), "Rounding adjustment."),
  paid_on: field(
    Optional(UnixTime),
    "The timestamp indicating the date & time the order's invoice got paid.",
  ),
  shipping_cut_off_date: field(
    Optional(UnixTime),
    "The time after which an order becomes unservicable.",
  ),
  created_at: field(UnixTime, "The time at which the order was created."),
  status_update_at: field(
    Optional(UnixTime),
    "The time at which the order status was last updated.",
  ),
  delivered_at: field(Optional(UnixTime), "The time at which the order was delivered."),
  shipped_at: field(Optional(UnixTime), "The time at which the order was shipped."),
  updated_at: field(Optional(UnixTime), "The order's last modified time."),
  cancelled_at: field(Optional(UnixTime), "The time at which the order was cancelled."),
  resent_status: field(Optional(Schema.String), "Resent status of the order."),
  is_resent: field(Schema.Boolean, "Show if the order is resent order or not."),
  original_order_id: field(
    Optional(Schema.String),
    "Refers to the original order id of the resent order.",
  ),
  discount: field(Optional(Long), "Total discount given for the order."),
  sub_total: field(Optional(Long), "The order's sub-total."),
  total: field(Optional(Long), "Total amount charged for the order."),
  currency_code: field(
    Optional(Schema.String),
    "The currency code (ISO 4217 format) for the invoice.",
  ),
  is_gifted: field(
    Optional(Schema.Boolean),
    "Boolean indicating whether this order is gifted or not.",
  ),
  gift_note: field(
    Optional(Schema.String),
    "The gift message added by the gifter during purchase.",
  ),
  gift_id: field(Optional(Schema.String), "The gift_id if the order is a gift order."),
  resend_reason: field(Optional(Schema.String), "Reason code for resending the order."),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this subscription.",
  ),
  order_line_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "The identifier for the order line item."),
          invoice_id: field(Schema.String, "The invoice of the line item."),
          invoice_line_item_id: field(
            Schema.String,
            "The invoice line item id associated with this order line item.",
          ),
          unit_price: field(Optional(Long), "The unit price."),
          description: field(Optional(Schema.String), "The line item description."),
          amount: field(Optional(Long), "The sub total, of the order line item."),
          fulfillment_quantity: field(
            Optional(Schema.Int),
            "The quantity that is going to get fulfilled for this order.",
          ),
          fulfillment_amount: field(
            Optional(Long),
            "The amount that is going to get fulfilled for this order(amount after tax and discount).",
          ),
          tax_amount: field(Optional(Long), "The total tax applied on this line item."),
          amount_paid: field(
            Optional(Long),
            "The total amount paid on the invoice, on behalf of this delivery.",
          ),
          amount_adjusted: field(
            Optional(Long),
            "The total amount adjusted on the invoice, on behalf of this delivery.",
          ),
          refundable_credits_issued: field(
            Optional(Long),
            "The total refundable credits issued on the invoice, on behalf of this delivery.",
          ),
          refundable_credits: field(
            Optional(Long),
            "The total amount issued as credits on behalf of this delivery.",
          ),
          is_shippable: field(
            Schema.Boolean,
            "Appliable only if configured to include non shippable charges in orders, specifies if the charge is applicable for shipping.",
          ),
          sku: field(Optional(Schema.String), "The SKU for the delivery."),
          status: field(Optional(Schema.String), "The status of this order."),
          entity_type: field(
            Schema.String,
            "Specifies the modelled entity (plan / addon etc) this line item is based on.",
          ),
          item_level_discount_amount: field(Optional(Long), "Item level discount amount."),
          discount_amount: field(Optional(Long), "The discount given on the order line item."),
          entity_id: field(
            Optional(Schema.String),
            "The identifier of the modelled entity this lineitem is based on.",
          ),
        }),
      ),
    ),
    "The list of line items for this order.",
  ),
  shipping_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the contact."),
        last_name: field(Optional(Schema.String), "The last name of the contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "The state/province name."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Shipping address for the order.",
  ),
  billing_address: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "The first name of the billing contact."),
        last_name: field(Optional(Schema.String), "The last name of the billing contact."),
        email: field(Optional(Schema.String), "The email address."),
        company: field(Optional(Schema.String), "The company name."),
        phone: field(Optional(Schema.String), "The phone number."),
        line1: field(Optional(Schema.String), "Address line 1."),
        line2: field(Optional(Schema.String), "Address line 2."),
        line3: field(Optional(Schema.String), "Address line 3."),
        city: field(Optional(Schema.String), "The name of the city."),
        state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        state: field(Optional(Schema.String), "State or Province."),
        country: field(Optional(Schema.String), "The billing address country of the customer."),
        zip: field(Optional(Schema.String), "Zip or postal code."),
        validation_status: field(Optional(Schema.String), "The address verification status."),
      }),
    ),
    "Billing address for the order.",
  ),
  line_item_taxes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Optional(Schema.String),
            "The unique reference id of the line item for which the tax is applicable.",
          ),
          tax_name: field(Schema.String, "The name of the tax applied."),
          tax_rate: field(Schema.Finite, "The rate of tax used to calculate tax amount."),
          date_to: field(
            Optional(UnixTime),
            "Indicates the service period end of the tax rate for the line item.",
          ),
          date_from: field(
            Optional(UnixTime),
            "Indicates the service period start of the tax rate for the line item.",
          ),
          prorated_taxable_amount: field(
            Optional(Schema.Finite),
            "Indicates the prorated line item amount in cents.",
          ),
          is_partial_tax_applied: field(
            Optional(Schema.Boolean),
            "Indicates if tax is applied only on a portion of the line item amount.",
          ),
          is_non_compliance_tax: field(
            Optional(Schema.Boolean),
            "Indicates the non-compliance tax that should not be reported to the jurisdiction.",
          ),
          taxable_amount: field(
            Long,
            "Indicates the actual portion of the line item amount that is taxable.",
          ),
          tax_amount: field(Long, "The tax amount."),
          tax_juris_type: field(Optional(Schema.String), "The type of tax jurisdiction."),
          tax_juris_name: field(Optional(Schema.String), "The name of the tax jurisdiction."),
          tax_juris_code: field(Optional(Schema.String), "The tax jurisdiction code."),
          tax_amount_in_local_currency: field(
            Optional(Long),
            "Total tax amount in the currency of the place of supply.",
          ),
          local_currency_code: field(
            Optional(Schema.String),
            "The currency code (ISO 4217 format) of the place of supply in which VAT needs to be converted and displayed.",
          ),
        }),
      ),
    ),
    "The list of taxes applied on the order line items.",
  ),
  line_item_discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          line_item_id: field(
            Schema.String,
            "The unique reference id of the line item for which the discount is applicable.",
          ),
          discount_type: field(Schema.String, "Type of this discount line item."),
          entity_id: field(
            Optional(Schema.String),
            "When the deduction is due to a coupon or a discount, then this is the id of the coupon or discount.",
          ),
          discount_amount: field(Long, "Discount amount."),
        }),
      ),
    ),
    "The list of discounts applied for the order.",
  ),
  linked_credit_notes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          amount: field(Optional(Long), "The amount issued for this order."),
          type: field(Schema.String, "The credit note type."),
          id: field(Schema.String, "Credit-note id."),
          status: field(Schema.String, "The credit note status."),
          amount_adjusted: field(
            Optional(Long),
            "Total amount adjusted on the order for the linked credit note.",
          ),
          amount_refunded: field(
            Optional(Long),
            "Total refundable credits issued on the order for the linked credit note.",
          ),
        }),
      ),
    ),
    "The credit notes linked to the order.",
  ),
  resent_orders: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          order_id: field(Schema.String, "The order which is linked."),
          reason: field(Optional(Schema.String), "The order resent reason."),
          amount: field(Optional(Long), "Value of the resent order."),
        }),
      ),
    ),
    "The list of resent orders applied on the order.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const InvoiceSchema = Schema.Struct({ ...InvoiceFields, _af_deleted: deleted })
  .annotate({ description: "Invoices, with their line items, taxes, discounts and payments." })
  .pipe(Iceberg.identifier("id"));

export const CreditNoteSchema = Schema.Struct({ ...CreditNoteFields, _af_deleted: deleted })
  .annotate({ description: "Credit notes, with their line items, taxes and refunds." })
  .pipe(Iceberg.identifier("id"));

export const EinvoiceSchema = Schema.Struct({ ...EinvoiceFields, _af_deleted: deleted })
  .annotate({ description: "E-invoices sent to tax networks for invoices and credit notes." })
  .pipe(Iceberg.identifier("id"));

export const QuoteSchema = Schema.Struct({ ...QuoteFields, _af_deleted: deleted })
  .annotate({ description: "Quotes for new or changed subscriptions and one-time charges." })
  .pipe(Iceberg.identifier("id"));

export const OrderSchema = Schema.Struct({ ...OrderFields, _af_deleted: deleted })
  .annotate({ description: "Orders to ship for invoices." })
  .pipe(Iceberg.identifier("id"));
