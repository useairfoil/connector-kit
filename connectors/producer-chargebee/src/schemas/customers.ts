import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import {
  customFields,
  deleted,
  field,
  Json,
  Long,
  Optional,
  readAt,
  UnixTime,
  version,
} from "./shared";

export const CustomerFields = {
  id: field(Schema.String, "The unique identifier of the customer resource."),
  first_name: field(Optional(Schema.String), "First name of the customer."),
  last_name: field(Optional(Schema.String), "Last name of the customer."),
  email: field(Optional(Schema.String), "Email of the customer."),
  phone: field(Optional(Schema.String), "Phone number of the customer."),
  company: field(Optional(Schema.String), "Company name of the customer."),
  vat_number: field(Optional(Schema.String), "The VAT/tax registration number for the customer."),
  auto_collection: field(
    Schema.String,
    "Whether to charge the customer's card automatically when an invoice is due: `on` or `off`.",
  ),
  offline_payment_method: field(
    Optional(Schema.String),
    "The preferred offline payment method for the customer.",
  ),
  net_term_days: field(
    Schema.Int,
    "The number of days from invoice.date until payment for the invoice is due.",
  ),
  vat_number_validated_time: field(
    Optional(UnixTime),
    "Returns the recent VAT number validation time.",
  ),
  vat_number_status: field(Optional(Schema.String), "Represents the VAT validation status."),
  allow_direct_debit: field(Schema.Boolean, "Whether the customer can pay via Direct Debit."),
  is_location_valid: field(
    Optional(Schema.Boolean),
    "When the customer uses a card payment source, this attribute specifies whether the country of the customer and the card issuer are the same.",
  ),
  created_at: field(UnixTime, "Timestamp indicating when this customer resource is created."),
  created_from_ip: field(
    Optional(Schema.String),
    "The IP address of the customer when this customer record was created.",
  ),
  exemption_details: field(Optional(Json), "Indicates the exemption information."),
  taxability: field(Optional(Schema.String), "Specifies if the customer is liable for tax."),
  entity_code: field(
    Optional(Schema.String),
    "The exemption category of the customer, for USA and Canada.",
  ),
  exempt_number: field(
    Optional(Schema.String),
    "Any string value that will cause the sale to be exempted.",
  ),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this customer was last updated.",
  ),
  locale: field(
    Optional(Schema.String),
    "Determines which region-specific language Chargebee uses to communicate with the customer.",
  ),
  billing_date: field(
    Optional(Schema.Int),
    "Specifies the day of the month for subscription renewals on month-based or year-based plans.",
  ),
  billing_month: field(
    Optional(Schema.Int),
    "Specifies the renewal month for subscriptions on year-based plans.",
  ),
  billing_date_mode: field(
    Optional(Schema.String),
    "Indicates whether this customer's billing_date and billing_month values can be changed via the Change billing date API.",
  ),
  billing_day_of_week: field(
    Optional(Schema.String),
    "Applicable when calendar billing (with customer specific billing date support) is enabled.",
  ),
  billing_day_of_week_mode: field(
    Optional(Schema.String),
    "Indicates whether this customer's billing_day_of_week value is derived as per configurations or its specifically set (overriden).",
  ),
  pii_cleared: field(
    Optional(Schema.String),
    "Indicates whether this customer's personal information has been cleared.",
  ),
  auto_close_invoices: field(
    Optional(Schema.Boolean),
    "Override for this customer, the site-level setting for auto-closing invoices.",
  ),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  active_id: field(
    Optional(Schema.String),
    "Represents the id of the active version of the customer resource.",
  ),
  fraud_flag: field(
    Optional(Schema.String),
    "Indicates whether or not the customer has been identified as fraudulent.",
  ),
  primary_payment_source_id: field(
    Optional(Schema.String),
    "The identifier of the customer's primary payment source.",
  ),
  backup_payment_source_id: field(
    Optional(Schema.String),
    "The identifier of the customer's backup payment source.",
  ),
  invoice_notes: field(
    Optional(Schema.String),
    "A note for the customer that appears on all their invoice PDFs.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this subscription.",
  ),
  preferred_currency_code: field(
    Optional(Schema.String),
    "Specifies the customer's preferred currency in ISO 4217 format.",
  ),
  promotional_credits: field(Long, "The balance of promotional credits available to the customer."),
  unbilled_charges: field(Long, "Total unbilled charges for this customer."),
  refundable_credits: field(Long, "Refundable credits balance of this customer."),
  excess_payments: field(Long, "Total unused payments associated with the customer."),
  is_einvoice_enabled: field(
    Optional(Schema.Boolean),
    "Determines whether the customer is e-invoiced.",
  ),
  einvoicing_method: field(
    Optional(Schema.String),
    "Determines whether to send e-invoice manually or automatic.",
  ),
  meta_data: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the customer.",
  ),
  registered_for_gst: field(
    Optional(Schema.Boolean),
    "Confirms that a customer is registered under GST. If set to true then the Reverse Charge Mechanism is applicable.",
  ),
  consolidated_invoicing: field(
    Optional(Schema.Boolean),
    "Indicates whether invoices raised on the same day for the customer are consolidated.",
  ),
  customer_type: field(Optional(Schema.String), "Indicates the Avalara customer type."),
  business_customer_without_vat_number: field(
    Optional(Schema.Boolean),
    "Confirms that a customer is a valid business without an EU/UK VAT number.",
  ),
  client_profile_id: field(
    Optional(Schema.String),
    "The Avalara client profile ID assigned to the customer.",
  ),
  use_default_hierarchy_settings: field(
    Optional(Schema.Boolean),
    "Indicates whether the site-default settings are being used for controlling access to the customer's information.",
  ),
  vat_number_prefix: field(
    Optional(Schema.String),
    "An overridden value for the first two characters of the full VAT number.",
  ),
  entity_identifier_scheme: field(
    Optional(Schema.String),
    "The Peppol BIS scheme associated with the vat_number of the customer.",
  ),
  entity_identifier_standard: field(
    Optional(Schema.String),
    "The standard used for specifying the entity_identifier_scheme.",
  ),
  brand_id: field(Optional(Schema.String), "The unique ID of the brand this customer belongs to."),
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
    "Billing address for a customer.",
  ),
  referral_urls: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          external_customer_id: field(
            Optional(Schema.String),
            "External customer id in the referral system.",
          ),
          referral_sharing_url: field(Schema.String, "Referral sharing url for the customer."),
          created_at: field(UnixTime, "The referral url creation time."),
          updated_at: field(UnixTime, "The referral url updation time."),
          referral_campaign_id: field(Schema.String, "Referral campaign id."),
          referral_account_id: field(Schema.String, "Referral account id."),
          referral_external_campaign_id: field(
            Optional(Schema.String),
            "Referral external campaign id.",
          ),
          referral_system: field(Schema.String, "Url for the referral system account."),
        }),
      ),
    ),
    "List of referral urls for the customer (if applicable).",
  ),
  contacts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Unique reference ID provided for the contact."),
          first_name: field(Optional(Schema.String), "First name of the contact."),
          last_name: field(Optional(Schema.String), "Last name of the contact."),
          email: field(Schema.String, "Email of the contact."),
          phone: field(Optional(Schema.String), "Phone number of the contact."),
          label: field(Optional(Schema.String), "Label/Tag provided for contact."),
          enabled: field(Schema.Boolean, "Contact enabled / disabled."),
          send_account_email: field(
            Schema.Boolean,
            "Whether Account Emails option is enabled for the contact.",
          ),
          send_billing_email: field(
            Schema.Boolean,
            "Whether Billing Emails option is enabled for the contact.",
          ),
        }),
      ),
    ),
    "Contacts.",
  ),
  payment_method: field(
    Optional(
      Schema.Struct({
        type: field(Schema.String, "Type of payment source."),
        gateway: field(Schema.String, "Name of the gateway the payment method is associated with."),
        gateway_account_id: field(
          Optional(Schema.String),
          "The gateway account this payment method is stored with.",
        ),
        status: field(Schema.String, "Current status of the payment source."),
        reference_id: field(Schema.String, "The reference id."),
      }),
    ),
    "Primary Payment Source of the customer.",
  ),
  balances: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          promotional_credits: field(Long, "Promotional credits balance of this customer."),
          excess_payments: field(Long, "Total unused payments associated with the customer."),
          refundable_credits: field(Long, "Refundable credits balance of this customer."),
          unbilled_charges: field(Long, "Total unbilled charges for this customer."),
          currency_code: field(Schema.String, "The currency code (ISO 4217 format) for balance."),
          business_entity_id: field(
            Optional(Schema.String),
            "The unique identifier of the business entity associated with this balance.",
          ),
        }),
      ),
    ),
    "The list of balances for this customer.",
  ),
  entity_identifiers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "The unique id for the entity_identifier in Chargebee."),
          value: field(Optional(Schema.String), "The value of the entity_identifier."),
          scheme: field(
            Schema.String,
            "The Peppol BIS scheme associated with the vat_number of the customer.",
          ),
          standard: field(
            Optional(Schema.String),
            "The standard used for specifying the entity_identifier scheme.",
          ),
        }),
      ),
    ),
    "Each element of the entity_identifiers[] array identifies a specific customer entity with the e-invoicing system.",
  ),
  tax_providers_fields: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          provider_name: field(Schema.String, "Name of the tax vendor currently we support."),
          field_id: field(
            Schema.String,
            "Field id of the attribute which tax vendor has provided while getting onboarded with us.",
          ),
          field_value: field(Schema.String, "Field value of the corresponding tax field."),
        }),
      ),
    ),
    "This represents information related to custom Tax Provider Fields.",
  ),
  relationship: field(
    Optional(
      Schema.Struct({
        parent_id: field(
          Optional(Schema.String),
          "The id of the immediate parent of this customer under account hierarchy.",
        ),
        payment_owner_id: field(
          Schema.String,
          "The id of the customer responsible for paying the invoices for this customer.",
        ),
        invoice_owner_id: field(
          Schema.String,
          "The id of the customer who receives the invoice for charges incurred by the customer.",
        ),
      }),
    ),
    "The account hierarchy relationship that the customer is part of.",
  ),
  parent_account_access: field(
    Optional(
      Schema.Struct({
        portal_edit_child_subscriptions: field(
          Optional(Schema.String),
          "Determines the parent's access to the child's subscriptions in the Self-Serve Portal.",
        ),
        portal_download_child_invoices: field(
          Optional(Schema.String),
          "Determines the parent's access to the child's invoices in the Self-Serve Portal.",
        ),
        send_subscription_emails: field(
          Schema.Boolean,
          "Determines whether the parent receives email notifications for the child's subscriptions.",
        ),
        send_invoice_emails: field(
          Schema.Boolean,
          "Determines whether the parent receives email notifications for the child's invoices.",
        ),
        send_payment_emails: field(
          Schema.Boolean,
          "Determines whether, the parent receives email notifications for payment-related activities on the child's invoices.",
        ),
      }),
    ),
    "Account hierarchy settings, when the customer is part of one.",
  ),
  child_account_access: field(
    Optional(
      Schema.Struct({
        portal_edit_subscriptions: field(
          Optional(Schema.String),
          "Determines the child's access to its own subscriptions in the Self-Serve Portal.",
        ),
        portal_download_invoices: field(
          Optional(Schema.String),
          "Determines the child's access to its own invoices in the Self-Serve Portal.",
        ),
        send_subscription_emails: field(
          Schema.Boolean,
          "Determines whether the child account receives email notifications for its subscriptions.",
        ),
        send_invoice_emails: field(
          Schema.Boolean,
          "Determines whether the child account receives email notifications for its invoices.",
        ),
        send_payment_emails: field(
          Schema.Boolean,
          "Determines whether the child account receives email notifications for payment-related activities for its invoices.",
        ),
      }),
    ),
    "When the customer is part of an account hierarchy, this attribute defines the level of access that the customer has to its own information.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const PaymentSourceFields = {
  id: field(Schema.String, "Identifier of the payment source."),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this payment source resource was last updated.",
  ),
  created_at: field(UnixTime, "Timestamp indicating when this payment source resource is created."),
  customer_id: field(
    Schema.String,
    "Identifier of the customer with whom this payment source is associated.",
  ),
  type: field(Schema.String, "Type of payment source."),
  reference_id: field(Schema.String, "The reference id."),
  status: field(Schema.String, "Current status of the payment source."),
  gateway: field(Schema.String, "Name of the gateway this payment source is stored with."),
  gateway_account_id: field(
    Optional(Schema.String),
    "The gateway account to which this payment source is stored with.",
  ),
  ip_address: field(Optional(Schema.String), "The IP address of the customer."),
  issuing_country: field(Optional(Schema.String), "Two-letter(alpha2) ISO country code."),
  vault_token: field(Optional(Json), "When present, the payment source has been vaulted."),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this payment_source.",
  ),
  card: field(
    Optional(
      Schema.Struct({
        first_name: field(Optional(Schema.String), "Cardholder's first name."),
        last_name: field(Optional(Schema.String), "Cardholder's last name."),
        email: field(Optional(Schema.String), "Email address of the cardholder."),
        iin: field(Schema.String, "The Issuer Identification Number, i.e."),
        last4: field(Schema.String, "Last four digits of the card number."),
        brand: field(Schema.String, "Card brand."),
        funding_type: field(Schema.String, "Card Funding type."),
        expiry_month: field(Schema.Int, "Card expiry month."),
        expiry_year: field(Schema.Int, "Card expiry year."),
        billing_addr1: field(
          Optional(Schema.String),
          "Address line 1, as available in card billing address.",
        ),
        billing_addr2: field(
          Optional(Schema.String),
          "Address line 2, as available in card billing address.",
        ),
        billing_city: field(Optional(Schema.String), "City, as available in card billing address."),
        billing_state_code: field(
          Optional(Schema.String),
          "The ISO 3166-2 state/province code without the country prefix.",
        ),
        billing_state: field(Optional(Schema.String), "The state/province name."),
        billing_country: field(
          Optional(Schema.String),
          "The billing address country of the customer.",
        ),
        billing_zip: field(
          Optional(Schema.String),
          "Postal or Zip code, as available in card billing address.",
        ),
        masked_number: field(
          Optional(Schema.String),
          "Masked credit card number that is safe to show.",
        ),
      }),
    ),
    "Card details associated with this payment source.",
  ),
  bank_account: field(
    Optional(
      Schema.Struct({
        last4: field(Schema.String, "Last four digits of the bank account number."),
        name_on_account: field(
          Optional(Schema.String),
          "Account holder's name as per bank account.",
        ),
        first_name: field(
          Optional(Schema.String),
          "Account holder's first name as per bank account.",
        ),
        last_name: field(
          Optional(Schema.String),
          "Account holder's last name as per bank account.",
        ),
        direct_debit_scheme: field(
          Optional(Schema.String),
          "Bank account's scheme to which the mandate and associated payments are submitted.",
        ),
        bank_name: field(Optional(Schema.String), "Name of account holder's bank."),
        mandate_id: field(Optional(Schema.String), "Mandate Id."),
        account_type: field(
          Optional(Schema.String),
          "Represents the account type used to create a payment source.",
        ),
        echeck_type: field(Optional(Schema.String), "For Authorize.net ACH users only."),
        account_holder_type: field(Optional(Schema.String), "For Stripe ACH users only."),
        email: field(Optional(Schema.String), "Account holder's email address."),
      }),
    ),
    "Bank account details the direct debit or ACH or NetBanking agreement/mandate created with this payment source.",
  ),
  boleto: field(
    Optional(
      Schema.Struct({
        last4: field(
          Schema.String,
          "Last four digits of unique id for voucher payment source ex: tax_id.",
        ),
        first_name: field(
          Optional(Schema.String),
          "Customer first name as per voucher payment source.",
        ),
        last_name: field(
          Optional(Schema.String),
          "Customer last name as per voucher payment source.",
        ),
        email: field(
          Optional(Schema.String),
          "Email address associated Customer's voucher payment source.",
        ),
      }),
    ),
    "Boleto payment source details of the customer.",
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
    "Billing address for the payment source.",
  ),
  amazon_payment: field(
    Optional(
      Schema.Struct({
        email: field(
          Optional(Schema.String),
          "Email address associated with Amazon payment account.",
        ),
        agreement_id: field(Optional(Schema.String), "Billing agreement id."),
      }),
    ),
    "Amazon payments details associated with this payment source.",
  ),
  upi: field(
    Optional(
      Schema.Struct({
        vpa: field(
          Optional(Schema.String),
          "A unique identifier mapped with an individuals bank account to help UPI track the account.",
        ),
      }),
    ),
    "Represents the payment method that allows you to make payments directly using a bank account.",
  ),
  paypal: field(
    Optional(
      Schema.Struct({
        email: field(
          Optional(Schema.String),
          "Email address associated with PayPal Express Checkout.",
        ),
        agreement_id: field(Optional(Schema.String), "Billing agreement id."),
      }),
    ),
    "PayPal Express Checkout details associated with this payment source.",
  ),
  venmo: field(
    Optional(
      Schema.Struct({
        user_name: field(
          Optional(Schema.String),
          "User name associated with customer's account in Venmo.",
        ),
      }),
    ),
    "Venmo details associated with this payment source.",
  ),
  klarna_pay_now: field(
    Optional(
      Schema.Struct({
        email: field(
          Optional(Schema.String),
          "Email address associated Customer's klarna payment source.",
        ),
      }),
    ),
    "Klarna Pay Now payment source details of the customer.",
  ),
  mandates: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "A unique mandate identifier used for recurring payments."),
          subscription_id: field(
            Schema.String,
            "Chargebee's subscription id used to find the mapping between the payment source and the Subscription.",
          ),
          created_at: field(UnixTime, "Timestamp indicating when the mandate is created."),
        }),
      ),
    ),
    "Mandate details associated with the payment source.",
  ),
  network_transaction_reference: field(
    Optional(
      Schema.Struct({
        original_network_transaction_id: field(
          Optional(Schema.String),
          "The identifier the card network (for example Visa or Mastercard) assigned to the original customer-initiated transaction that established.",
        ),
        original_mastercard_transaction_link_id: field(
          Optional(Schema.String),
          "The Mastercard Transaction Link ID (TLID) returned for the original customer-initiated transaction that established this stored-credential.",
        ),
      }),
    ),
    "The original network transaction identifiers stored on this payment source.",
  ),
  resource_version: version,
};

export const PromotionalCreditFields = {
  id: field(Schema.String, "Unique reference ID provided for promotional credits."),
  customer_id: field(Schema.String, "Identifier of the customer."),
  type: field(Schema.String, "Type of promotional credits."),
  amount_in_decimal: field(Optional(Schema.String), "Amount in decimal."),
  amount: field(Long, "Promotional credits amount."),
  currency_code: field(
    Schema.String,
    "The currency code (ISO 4217 format) for promotional credit.",
  ),
  description: field(Schema.String, "Detailed description of this promotional credits."),
  credit_type: field(Schema.String, "Type of promotional credits provided to customer."),
  reference: field(Optional(Schema.String), "Describes why promotional credits were provided."),
  closing_balance: field(Long, "Closing balance as on end date."),
  done_by: field(Optional(Schema.String), "The user who added/deducted the credit."),
  created_at: field(
    UnixTime,
    "Timestamp indicating when this promotional credit resource is created.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique identifier of the business entity associated with this promotional credit.",
  ),
};

export const CommentFields = {
  id: field(Schema.String, "Unique identifier for the comment."),
  entity_type: field(Schema.String, "Type of the entity this comment generated for."),
  added_by: field(Optional(Schema.String), "The user who created the comment."),
  notes: field(Schema.String, "Actual notes for the comment."),
  created_at: field(UnixTime, "The time at which this comment was created."),
  type: field(Schema.String, "Type of comment this is."),
  entity_id: field(Schema.String, "Unique identifier of the entity."),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique identifier of the business entity associated with this comment.",
  ),
};

export const CustomerSchema = Schema.Struct({ ...CustomerFields, _af_deleted: deleted })
  .annotate({ description: "Customers, with their billing address and balances." })
  .pipe(Iceberg.identifier("id"));

export const PaymentSourceSchema = Schema.Struct({ ...PaymentSourceFields, _af_deleted: deleted })
  .annotate({
    description:
      "Saved payment methods of customers, such as cards and bank accounts. Card numbers are masked.",
  })
  .pipe(Iceberg.identifier("id"));

export const PromotionalCreditSchema = Schema.Struct(PromotionalCreditFields)
  .annotate({ description: "Promotional credits given to or taken from customers." })
  .pipe(Iceberg.identifier("id"));

export const CommentSchema = Schema.Struct({ ...CommentFields, readAt })
  .annotate({ description: "Notes added to customers, subscriptions, invoices and other records." })
  .pipe(Iceberg.identifier("id"));
