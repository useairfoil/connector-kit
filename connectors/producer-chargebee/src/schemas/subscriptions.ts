import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import {
  customFields,
  deleted,
  field,
  Json,
  Long,
  Millis,
  Optional,
  readAt,
  UnixTime,
  version,
} from "./shared";

export const SubscriptionFields = {
  id: field(Schema.String, "The unique identifier of the subscription resource."),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format ) of the subscription."),
  billing_period: field(
    Optional(Schema.Int),
    "Specifies the length of each billing cycle (or term) of the subscription, expressed in the unit defined by billing_period_unit.",
  ),
  billing_period_unit: field(
    Optional(Schema.String),
    "Specifies the unit used to measure the billing_period.",
  ),
  start_date: field(Optional(UnixTime), "Applicable only for 'future' subscriptions."),
  trial_end: field(Optional(UnixTime), "End of the trial period for the subscription."),
  remaining_billing_cycles: field(
    Optional(Schema.Int),
    "When the subscription is not on a contract term: this value is the number of billing cycles remaining after the current cycle.",
  ),
  po_number: field(Optional(Schema.String), "Purchase order number for this subscription."),
  auto_collection: field(
    Optional(Schema.String),
    "Defines whether payments need to be collected automatically for this subscription.",
  ),
  plan_quantity_in_decimal: field(
    Optional(Schema.String),
    "The decimal representation of the quantity of the plan purchased.",
  ),
  plan_unit_price_in_decimal: field(
    Optional(Schema.String),
    "The decimal representation of the price or per-unit price of the plan.",
  ),
  customer_id: field(
    Schema.String,
    "Identifier of the customer with whom this subscription is associated.",
  ),
  status: field(Schema.String, "Current state of the subscription."),
  trial_start: field(Optional(UnixTime), "Start of the trial period for the subscription."),
  trial_end_action: field(
    Optional(Schema.String),
    "Applicable only when End-of-trial Action has been enabled for the site.",
  ),
  current_term_start: field(
    Optional(UnixTime),
    "Start of the current billing period of the subscription.",
  ),
  current_term_end: field(
    Optional(UnixTime),
    "End of the current billing period of the subscription.",
  ),
  next_billing_at: field(
    Optional(UnixTime),
    "The date/time at which the next billing for the subscription happens.",
  ),
  created_at: field(Optional(UnixTime), "The time at which the subscription was created."),
  started_at: field(Optional(UnixTime), "Time at which the subscription was started."),
  activated_at: field(
    Optional(UnixTime),
    "Time at which the subscription status last changed to active.",
  ),
  contract_term_billing_cycle_on_renewal: field(
    Optional(Schema.Int),
    "Number of billing cycles the new contract term should run for, on contract renewal.",
  ),
  override_relationship: field(
    Optional(Schema.Boolean),
    "If true, ignores the hierarchy relationship and uses customer as payment and invoice owner.",
  ),
  pause_date: field(
    Optional(UnixTime),
    "When a pause has been scheduled, it is the date/time of scheduled pause.",
  ),
  resume_date: field(
    Optional(UnixTime),
    "For a paused subscription, it is the date/time when the subscription is scheduled to resume.",
  ),
  cancelled_at: field(
    Optional(UnixTime),
    "Time at which subscription was cancelled or is set to be cancelled.",
  ),
  cancel_reason: field(Optional(Schema.String), "The reason for canceling the subscription."),
  created_from_ip: field(Optional(Schema.String), "The IP address of the user."),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when the item was last updated."),
  has_scheduled_advance_invoices: field(
    Schema.Boolean,
    "The subscription has an advance invoicing schedule.",
  ),
  has_scheduled_changes: field(
    Schema.Boolean,
    "Indicates whether a change is scheduled on the subscription.",
  ),
  payment_source_id: field(
    Optional(Schema.String),
    "Payment source attached to this subscription.",
  ),
  plan_free_quantity_in_decimal: field(
    Optional(Schema.String),
    "The free_quantity_in_decimal as set for the plan.",
  ),
  plan_amount_in_decimal: field(
    Optional(Schema.String),
    "The decimal representation of the total amount for the plan, in major units of the currency.",
  ),
  cancel_schedule_created_at: field(
    Optional(UnixTime),
    "This is the date/time at which the most recent cancellation schedule for the subscription was created in Chargebee.",
  ),
  offline_payment_method: field(
    Optional(Schema.String),
    "The preferred offline payment method for the subscription.",
  ),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  net_term_days: field(
    Optional(Schema.Int),
    "The Net D value explicitly set for this subscription.",
  ),
  active_id: field(
    Optional(Schema.String),
    "Represents the id of the active version of the subscription resource.",
  ),
  due_invoices_count: field(
    Optional(Schema.Int),
    "Total number of invoices that are due for payment against the subscription.",
  ),
  due_since: field(Optional(UnixTime), "Time since this subscription has unpaid invoices."),
  total_dues: field(Optional(Long), "Total invoice due amount for this subscription."),
  mrr: field(Optional(Long), "Monthly recurring revenue for the subscription."),
  exchange_rate: field(
    Optional(Schema.Finite),
    "Exchange rate used for base currency conversion.This value is updated to the rate configured on your site each time any change is made to.",
  ),
  base_currency_code: field(
    Optional(Schema.String),
    "The currency code (ISO 4217 format ) of the site's base currency.",
  ),
  invoice_notes: field(
    Optional(Schema.String),
    "A customer-facing note added to all invoices associated with this subscription.",
  ),
  meta_data: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the subscription.",
  ),
  changes_scheduled_at: field(
    Optional(UnixTime),
    "The date-time at which the subscription change is scheduled to happen.",
  ),
  cancel_reason_code: field(Optional(Schema.String), "Reason code for canceling the subscription."),
  free_period: field(
    Optional(Schema.Int),
    "The period of time by which the first term of the subscription is extended free of charge.",
  ),
  free_period_unit: field(Optional(Schema.String), "The time unit for free_period."),
  create_pending_invoices: field(
    Optional(Schema.Boolean),
    "Indicates whether the invoices for this subscription are generated with a pending status.",
  ),
  auto_close_invoices: field(
    Optional(Schema.Boolean),
    "Set to false to override for this subscription, the site-level setting for auto-closing invoices.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this subscription.",
  ),
  decommissioned: field(
    Schema.Boolean,
    "Indicates whether the subscription has been decommissioned.",
  ),
  brand_id: field(
    Optional(Schema.String),
    "The unique ID of the brand this subscription belongs to.",
  ),
  subscription_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          item_price_id: field(Schema.String, "The unique identifier of the item price."),
          item_type: field(Schema.String, "The type of item."),
          quantity: field(Optional(Schema.Int), "The quantity of the item purchased."),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of the item purchased.",
          ),
          unit_price: field(Optional(Long), "The price/per unit price of the item."),
          unit_price_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the price or per-unit price of the plan.",
          ),
          amount: field(
            Optional(Long),
            "The total amount for the item as determined from unit_price, free_quantity, quantity and item_tiers as applicable.",
          ),
          current_term_start: field(
            Optional(UnixTime),
            "The beginning of the item's current billing period.",
          ),
          current_term_end: field(
            Optional(UnixTime),
            "The end of the item's current billing period.",
          ),
          next_billing_at: field(
            Optional(UnixTime),
            "The date or time at when the next billing for the item is scheduled to occur.",
          ),
          amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the total amount for the item, in major units of the currency.",
          ),
          billing_period: field(
            Optional(Schema.Int),
            "Specifies the length of each billing cycle for this subscription item.",
          ),
          billing_period_unit: field(
            Optional(Schema.String),
            "Specifies the unit used to measure the subscription_items.billing_period.",
          ),
          free_quantity: field(
            Optional(Schema.Int),
            "The free_quantity of the plan-item as specified for the item price.",
          ),
          free_quantity_in_decimal: field(
            Optional(Schema.String),
            "The free_quantity_in_decimal as set for the item price.",
          ),
          trial_end: field(
            Optional(UnixTime),
            "The date/time when the trial period of the item ends.",
          ),
          billing_cycles: field(
            Optional(Schema.Int),
            "For the plan-item price: the value determines the number of billing cycles the subscription runs before canceling automatically.",
          ),
          service_period_days: field(
            Optional(Schema.Int),
            "The service period of the item in days from the day of charge.",
          ),
          charge_on_event: field(
            Optional(Schema.String),
            "When charge_on_option option is set to on_event, this parameter specifies the event at which the charge-item is applied to the subscription.",
          ),
          charge_once: field(
            Optional(Schema.Boolean),
            "Indicates if the charge-item is to be charged only once or each time the charge_on_event occurs.",
          ),
          charge_on_option: field(
            Optional(Schema.String),
            "Indicates when the charge-item is to be charged.",
          ),
          proration_type: field(
            Optional(Schema.String),
            "Specifies how to manage charges or credits for the addon during a subscription update.",
          ),
          usage_accumulation_reset_frequency: field(
            Optional(Schema.String),
            "Specifies the frequency at which the usage counter needs to be reset.",
          ),
          description: field(Optional(Schema.String), "Limited availability."),
        }),
      ),
    ),
    "Details of individual item prices that are part of this subscription.",
  ),
  item_tiers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          item_price_id: field(
            Schema.String,
            "The id of the item price to which this tier belongs.",
          ),
          starting_unit: field(Schema.Int, "The lowest value in the quantity tier."),
          ending_unit: field(Optional(Schema.Int), "The highest value in the quantity tier."),
          price: field(
            Long,
            "The per-unit price for the tier when the pricing_model is tiered or volume.",
          ),
          starting_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the lowest value of quantity in this tier.",
          ),
          ending_unit_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the highest value of quantity in this tier.",
          ),
          price_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the per-unit price for the tier when the pricing_model is tiered or volume.",
          ),
          pricing_type: field(Optional(Schema.String), "Pricing type for the tier."),
          package_size: field(
            Optional(Schema.Int),
            "Package size for the tier when pricing type is package.",
          ),
          index: field(
            Schema.Int,
            "The index number of the subscription to which the item price is added.",
          ),
        }),
      ),
    ),
    "The pricing details of subscription_items which have pricing_model as tiered, volume or stairstep.",
  ),
  charged_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          item_price_id: field(
            Schema.String,
            "A unique ID for your system to identify the item price.",
          ),
          last_charged_at: field(
            UnixTime,
            "Timestamp indicating when this charge item_price was last charged for this subscription.",
          ),
        }),
      ),
    ),
    "List of event based charge items that have already been charged.",
  ),
  coupons: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          coupon_id: field(Schema.String, "Used to uniquely identify the coupon."),
          apply_till: field(Optional(UnixTime), "The date till when the coupon can be applied."),
          applied_count: field(
            Schema.Int,
            "Number of times this coupon has been applied for this subscription.",
          ),
          coupon_code: field(Optional(Schema.String), "The coupon code used to redeem the coupon."),
        }),
      ),
    ),
    "List of coupons for this subscription.",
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
    "Shipping address for the subscription.",
  ),
  referral_info: field(
    Optional(
      Schema.Struct({
        referral_code: field(
          Optional(Schema.String),
          "Referral code if available for the subscription.",
        ),
        coupon_code: field(
          Optional(Schema.String),
          "Referral coupon code if available for the subscription.",
        ),
        referrer_id: field(
          Optional(Schema.String),
          "Referrer id if available for the subscription.",
        ),
        external_reference_id: field(
          Optional(Schema.String),
          "External reference id in referral system for the subscription.",
        ),
        reward_status: field(
          Optional(Schema.String),
          "Reward status for the referral subscription.",
        ),
        referral_system: field(
          Optional(Schema.String),
          "Source referral system for the referral subscription.",
        ),
        account_id: field(Schema.String, "Referral account id."),
        campaign_id: field(Schema.String, "Referral campaign id."),
        external_campaign_id: field(Optional(Schema.String), "Referral external campaign id."),
        friend_offer_type: field(
          Optional(Schema.String),
          "Friend offer type for the referral camapign.",
        ),
        referrer_reward_type: field(
          Optional(Schema.String),
          "Referrer reward type for the referral campaign.",
        ),
        notify_referral_system: field(
          Optional(Schema.String),
          "Whether or not to notify the referral purchases to the referral system.",
        ),
        destination_url: field(
          Optional(Schema.String),
          "Destination url for the referral campaign.",
        ),
        post_purchase_widget_enabled: field(
          Schema.Boolean,
          "Whether post purchase widget is enabled for this campaign.",
        ),
      }),
    ),
    "Referral details if exists for the subscription.",
  ),
  billing_override: field(
    Optional(
      Schema.Struct({
        max_excess_payment_usage: field(
          Optional(Long),
          "Maximum amount of excess payments that can be automatically applied to a single invoice associated with this subscription.",
        ),
        max_refundable_credits_usage: field(
          Optional(Long),
          "Maximum amount of refundable credits that can be automatically applied to a single invoice associated with this subscription.",
        ),
      }),
    ),
    "Specify limits on how credits and excess payments are applied to individual invoices for the subscription.",
  ),
  contract_term: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Id that uniquely identifies the contract term in the site."),
        status: field(Schema.String, "Current status of contract."),
        contract_start: field(UnixTime, "The start date of the contract term."),
        contract_end: field(UnixTime, "The end date of the contract term."),
        billing_cycle: field(
          Schema.Int,
          "The number of billing cycles of the subscription that the contract term is for.",
        ),
        action_at_term_end: field(
          Schema.String,
          "Action to be taken when the contract term completes.",
        ),
        total_contract_value: field(
          Long,
          "The sum of the totals of all the invoices raised as part of the contract term.",
        ),
        total_contract_value_before_tax: field(
          Long,
          "It refers to the total amount of revenue that is expected to be generated from a specific contract term.",
        ),
        cancellation_cutoff_period: field(
          Optional(Schema.Int),
          "The number of days before contract_end, during which the customer is barred from canceling the contract term.",
        ),
        created_at: field(UnixTime, "The date when the contract term was created."),
        subscription_id: field(
          Schema.String,
          "The Id of the subscription that this contract term is for.",
        ),
        remaining_billing_cycles: field(
          Optional(Schema.Int),
          "The number of subscription billing cycles remaining after the current one for the contract term.",
        ),
      }),
    ),
    "Contract terms for this subscription.",
  ),
  discounts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "An immutable unique id for the discount."),
          invoice_name: field(
            Optional(Schema.String),
            "The name of the discount as it should appear on customer-facing pages and documents such as invoices and hosted pages.",
          ),
          description: field(Optional(Schema.String), "Description."),
          type: field(Schema.String, "The type of discount."),
          percentage: field(
            Optional(Schema.Finite),
            "The percentage of the original amount that should be deducted from it.",
          ),
          amount: field(Optional(Long), "The value of the discount."),
          quantity: field(
            Optional(Schema.Int),
            "Specifies the number of free units provided for the item, without affecting the total quantity sold.",
          ),
          currency_code: field(
            Optional(Schema.String),
            "The currency code (ISO 4217 format ) of the discount.",
          ),
          duration_type: field(
            Schema.String,
            "Specifies the time duration for which this discount is attached to the subscription.",
          ),
          period: field(
            Optional(Schema.Int),
            "The duration of time for which the discount is attached to the subscription, in period_units.",
          ),
          period_unit: field(Optional(Schema.String), "The unit of time for period."),
          included_in_mrr: field(
            Schema.Boolean,
            "The discount is included in MRR calculations for your site.",
          ),
          apply_on: field(
            Schema.String,
            "The amount on the invoice to which the discount is applied.",
          ),
          item_price_id: field(
            Optional(Schema.String),
            "The id of the item price in the subscription to which the discount is to be applied.",
          ),
          created_at: field(UnixTime, "Timestamp indicating when this discount is created."),
          apply_till: field(
            Optional(UnixTime),
            "Specifies till when the limited period discount is applicable.",
          ),
          applied_count: field(
            Optional(Schema.Int),
            "Specifies the number of times the discount has been applied.",
          ),
          coupon_id: field(
            Schema.String,
            "Used to uniquely identify the coupon in your website/application and to integrate with Chargebee.",
          ),
          index: field(
            Schema.Int,
            "The index number of the subscription to which the item price is added.",
          ),
        }),
      ),
    ),
    "List of discounts currently attached to the subscription.",
  ),
  plan_id: field(Optional(Schema.String), "Identifier of the plan for this subscription."),
  plan_quantity: field(Optional(Schema.Int), "Represents the plan quantity for this subscription."),
  plan_unit_price: field(Optional(Long), "Amount that will override the Plan's default price."),
  setup_fee: field(Optional(Long), "Amount that will override the default setup fee."),
  plan_amount: field(Optional(Long), "The total amount for the plan."),
  plan_free_quantity: field(
    Optional(Schema.Int),
    "The units of the item that will be free with this Plan.",
  ),
  gift_id: field(Optional(Schema.String), "References the gift if it is a gifted subscription."),
  affiliate_token: field(Optional(Schema.String), "A unique tracking token."),
  addons: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Identifier of the addon."),
          quantity: field(Optional(Schema.Int), "Quantity of the addon."),
          unit_price: field(Optional(Long), "The price or per-unit-price of the addon."),
          amount: field(Optional(Long), "The total amount for the addon."),
          trial_end: field(Optional(UnixTime), "The time at which the trial ends for the addon."),
          remaining_billing_cycles: field(
            Optional(Schema.Int),
            "The number of billing cycles this addon will be attached to subscription.",
          ),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of the addon.",
          ),
          unit_price_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the price or per-unit price of the addon.",
          ),
          amount_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the total amount for the addon, in major units of the currency.",
          ),
          proration_type: field(
            Optional(Schema.String),
            "Specifies how to manage charges or credits for the addon during a subscription update.",
          ),
        }),
      ),
    ),
    "List of addons for this subscription with quantity(if applicable).",
  ),
  event_based_addons: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "A unique 'id' used to identify the addon."),
          quantity: field(Schema.Int, "Quantity of the addon."),
          unit_price: field(Long, "Amount that will override the Addon's default price."),
          on_event: field(Schema.String, "Event on which this addon will be charged."),
          charge_once: field(
            Schema.Boolean,
            "If enabled, the addon will be charged only at the first occurrence of the event.",
          ),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of the addon.",
          ),
          unit_price_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the price or per-unit price of the addon.",
          ),
        }),
      ),
    ),
    "List of non-recurring addons that will be charged on the occurrence of specified event.",
  ),
  charged_event_based_addons: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Addon id."),
          last_charged_at: field(
            UnixTime,
            "Timestamp indicating when this add-on was last charged for this subscription.",
          ),
        }),
      ),
    ),
    "List of event_based_addons that have already been charged.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const UsageFields = {
  id: field(Schema.String, "A unique and immutable id for the usage."),
  usage_date: field(UnixTime, "The time at which this usage occurred."),
  subscription_id: field(
    Schema.String,
    "The id of the subscription to which this usage record belongs.",
  ),
  item_price_id: field(Schema.String, "The id of the item price to which this usage belongs."),
  invoice_id: field(
    Optional(Schema.String),
    "When the usage has been invoiced, this is the id of the invoice.",
  ),
  line_item_id: field(
    Optional(Schema.String),
    "When the usage has been invoiced, this is the id of the invoice.line_item that the usage is for.",
  ),
  quantity: field(Schema.String, "The quantity specified for this usage record."),
  source: field(Optional(Schema.String), "The source from which the usage record was created."),
  note: field(Optional(Schema.String), "A note for this usage record."),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this usage resource was last updated.",
  ),
  created_at: field(UnixTime, "Timestamp indicating when the item was created."),
  resource_version: version,
};

export const UnbilledChargeFields = {
  id: field(Schema.String, "Uniquely identifies an unbilled charge."),
  customer_id: field(
    Optional(Schema.String),
    "A unique identifier for the customer being charged.",
  ),
  subscription_id: field(
    Optional(Schema.String),
    "A unique identifier for the subscription this charge belongs to.",
  ),
  date_from: field(Optional(UnixTime), "Start date of this charge."),
  date_to: field(Optional(UnixTime), "End date of this charge."),
  unit_amount: field(Optional(Long), "Unit amount of the charge item."),
  pricing_model: field(Optional(Schema.String), "The pricing scheme for this line item."),
  quantity: field(
    Optional(Schema.Int),
    "Quantity of the item which is represented by this charge.",
  ),
  amount: field(Optional(Long), "Total amount of this charge."),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) for the charge."),
  discount_amount: field(Optional(Long), "Total discounts for this charge."),
  description: field(Optional(Schema.String), "Detailed description about this charge."),
  entity_type: field(Schema.String, "Specifies the modelled entity this line item is based on."),
  entity_id: field(
    Optional(Schema.String),
    "The identifier of the modelled entity this charge is based on.",
  ),
  is_voided: field(Schema.Boolean, "Will be true if the charge has been voided."),
  voided_at: field(
    Optional(UnixTime),
    "Timestamp indicating the date and time this charge got voided.",
  ),
  unit_amount_in_decimal: field(
    Optional(Schema.String),
    "The decimal representation of the unit amount for the entity.",
  ),
  quantity_in_decimal: field(
    Optional(Schema.String),
    "The decimal representation of the quantity of this entity.",
  ),
  amount_in_decimal: field(
    Optional(Schema.String),
    "The decimal representation of the amount for the charge, in major units of the currency.",
  ),
  created_at: field(
    Optional(UnixTime),
    "Timestamp indicating when the unbilled charge was created.",
  ),
  updated_at: field(UnixTime, "Timestamp indicating when the unbilled charge was last updated."),
  is_advance_charge: field(
    Optional(Schema.Boolean),
    "The value of this parameter will be true if it is a recurring unbilled charge for a future term.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this unbilled charge.",
  ),
  tiers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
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
};

export const GiftFields = {
  id: field(Schema.String, "Uniquely identifies a gift."),
  status: field(Schema.String, "Status of the gift."),
  scheduled_at: field(
    Optional(UnixTime),
    "Indicates the date on which the gift notification is sent to the receiver.",
  ),
  auto_claim: field(Schema.Boolean, "When true, the claim happens automatically."),
  no_expiry: field(Schema.Boolean, "When true, indicates that the gift does not expire."),
  claim_expiry_date: field(Optional(UnixTime), "The date until which the gift can be claimed."),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this gift resource was last updated.",
  ),
  gifter: field(
    Schema.Struct({
      customer_id: field(Schema.String, "Gifter customer id."),
      invoice_id: field(Optional(Schema.String), "Invoice raised on the gifter."),
      signature: field(Optional(Schema.String), "Gifter sign-off name."),
      note: field(Optional(Schema.String), "Personalized message for the gift."),
    }),
    "Gifter details.",
  ),
  gift_receiver: field(
    Schema.Struct({
      customer_id: field(Schema.String, "Receiver customer id."),
      subscription_id: field(Schema.String, "Subscription created for the gift."),
      first_name: field(
        Optional(Schema.String),
        "First name of the receiver as given by the gifter.",
      ),
      last_name: field(
        Optional(Schema.String),
        "Last name of the receiver as given by the gifter,.",
      ),
      email: field(Optional(Schema.String), "Email of the receiver."),
    }),
    "Receiver details.",
  ),
  gift_timelines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          status: field(Schema.String, "Status of the gift."),
          occurred_at: field(Optional(UnixTime), "Timestamp indicating when this event occurred."),
        }),
      ),
    ),
    "Gift timeline details.",
  ),
  resource_version: field(Optional(Millis), "Time of the last change."),
};

export const OmnichannelSubscriptionFields = {
  id: field(Schema.String, "The ID generated by Chargebee for the omnichannel subscription."),
  id_at_source: field(Schema.String, "The identifier of the subscription in the source."),
  app_id: field(Schema.String, "App Identifier in Chargebee."),
  source: field(
    Schema.String,
    "The storefront where the purchase is originally made and managed (apple_app_store or google_play_store).",
  ),
  customer_id: field(
    Optional(Schema.String),
    "The id of the customer object that is associated with this purchase.",
  ),
  origin: field(
    Optional(Schema.String),
    "The two-letter ISO 3166 alpha-2 country code of the store where the subscription was purchased, such as US for the United States.",
  ),
  created_at: field(
    UnixTime,
    "Timestamp when the omnichannel_subscription was created in Chargebee.",
  ),
  purchased_at: field(
    Optional(UnixTime),
    "Timestamp (UTC) when the subscription was originally purchased in the app marketplace (initial purchase).",
  ),
  updated_at: field(
    UnixTime,
    "Indicates timestamp when the omnichannel_subscription was last updated.",
  ),
  omnichannel_subscription_items: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "Uniquely identifies an omnichannel_subscription_item."),
        item_id_at_source: field(
          Schema.String,
          "Product identifier of this subscription item in the source store.",
        ),
        item_parent_id_at_source: field(
          Optional(Schema.String),
          "Parent product identifier in the source store, when the store exposes a parent/child product hierarchy.",
        ),
        status: field(Schema.String, "Status of the omnichannel_subscription_item."),
        auto_renew_status: field(
          Optional(Schema.String),
          "Whether the subscription item is set to auto-renew at the end of the current term (on or off).",
        ),
        current_term_start: field(
          Optional(UnixTime),
          "Start of the current billing period of the subscription item.",
        ),
        current_term_end: field(
          Optional(UnixTime),
          "End of the current billing period of the subscription item.",
        ),
        expired_at: field(
          Optional(UnixTime),
          "Indicates timestamp when the subscription associated with the omnichannel_subscription_item was expired in the source.",
        ),
        expiration_reason: field(
          Optional(Schema.String),
          "Specifies the reason for the subscription expiration.",
        ),
        expiration_reason_at_source: field(
          Optional(Schema.String),
          "Expiration reason as reported by the source store (text or code).",
        ),
        cancelled_at: field(
          Optional(UnixTime),
          "Indicates timestamp when the subscription associated with the omnichannel_subscription_item was cancelled in the source.",
        ),
        cancellation_reason: field(
          Optional(Schema.String),
          "The reason the subscription item was cancelled.",
        ),
        cancellation_reason_at_source: field(
          Optional(Schema.String),
          "Cancellation reason as reported by the source store (text or code).",
        ),
        grace_period_expires_at: field(
          Optional(UnixTime),
          "Timestamp when the grace period for the omnichannel_subscription_item expires in the source.",
        ),
        resumes_at: field(
          Optional(UnixTime),
          "Timestamp when the subscription automatically resumes after being set to paused.",
        ),
        has_scheduled_changes: field(
          Schema.Boolean,
          "Indicates whether the omnichannel_subscription_item has any scheduled changes.",
        ),
        updated_at: field(
          UnixTime,
          "Indicates timestamp when the omnichannel_subscription_item was last updated in Chargebee.",
        ),
        resource_version: field(Optional(Long), "Version number of this resource."),
        omnichannel_subscription_item_offers: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                id: field(
                  Schema.String,
                  "Unique identifier for the omnichannel_subscription_item_offer.",
                ),
                offer_id_at_source: field(
                  Optional(Schema.String),
                  "Identifier of the offer on the source platform (for example, Apple App Store or Google Play Store).",
                ),
                category: field(Schema.String, "Indicates the functional purpose of the offer."),
                category_at_source: field(
                  Optional(Schema.String),
                  "Category label as defined by the source platform (for example, Apple App Store or Google Play Store).",
                ),
                type: field(
                  Schema.String,
                  "Indicates how the offer is applied from a pricing-model perspective.",
                ),
                type_at_source: field(
                  Optional(Schema.String),
                  "Offer type as recorded by the source platform (for example, Apple App Store or Google Play Store).",
                ),
                discount_type: field(
                  Optional(Schema.String),
                  "Discount strategy: percentage discount, fixed amount off, or fixed price override.",
                ),
                duration: field(
                  Schema.String,
                  "Indicates how long the offer applies to the subscription.",
                ),
                percentage: field(
                  Optional(Schema.Finite),
                  "Used when discount_type is percentage.",
                ),
                price_currency: field(
                  Optional(Schema.String),
                  "Three-letter ISO 4217 currency code for the offer price (for example, USD, EUR, INR).",
                ),
                price_units: field(
                  Optional(Long),
                  "Whole-unit portion of the offer amount (for example, 10 for $10.00).",
                ),
                price_nanos: field(
                  Optional(Long),
                  "Fractional part of the offer amount, expressed in nanos (billionths of the currency unit).",
                ),
                offer_term_start: field(
                  Optional(UnixTime),
                  "Timestamp when the offer becomes effective for the subscription item.",
                ),
                offer_term_end: field(
                  Optional(UnixTime),
                  "Timestamp when the offer becomes invalid.",
                ),
                resource_version: field(Optional(Long), "Version number of this resource."),
              }),
            ),
          ),
          "Represents the omnichannel_subscription_item_offers associated with the omnichannel_subscription_item.",
        ),
        upcoming_renewal: field(
          Optional(
            Schema.Struct({
              price_currency: field(
                Optional(Schema.String),
                "The three-letter ISO 4217 currency code in which the next renewal is set to occur (price_currency).",
              ),
              price_units: field(Optional(Long), "The whole units of the amount."),
              price_nanos: field(
                Optional(Long),
                "The fractional price amount, in nanos (billionths of the currency unit), for the next renewal.",
              ),
            }),
          ),
          "Information about the upcoming renewal price.",
        ),
        linked_item: field(
          Optional(
            Schema.Struct({
              id: field(
                Schema.String,
                "Represents the item_id of the Chargebee item linked to the omnichannel_subscription_item.",
              ),
              linked_at: field(
                Optional(UnixTime),
                "Indicates the timestamp when the mapping between the omnichannel_subscription_item and the Chargebee item was created in Chargebee.",
              ),
            }),
          ),
          "Represents an active product catalog mapping between an omnichannel_subscription_item and a Chargebee item.",
        ),
      }),
    ),
    "Items associated with the omnichannel_subscription.",
  ),
  initial_purchase_transaction: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Unique ID of an omnichannel_transaction."),
        id_at_source: field(Schema.String, "The store-native identifier for this transaction."),
        app_id: field(Schema.String, "App Identifier in Chargebee."),
        price_currency: field(
          Optional(Schema.String),
          "The three-letter ISO 4217 currency code associated with the transaction (price_currency).",
        ),
        price_units: field(Optional(Long), "The whole units of the amount."),
        price_nanos: field(
          Optional(Long),
          "The fractional price amount, in nanos (billionths of the currency unit).",
        ),
        type: field(Schema.String, "Omnichannel transaction type that describes this transaction."),
        transacted_at: field(
          Optional(UnixTime),
          "Timestamp denoting when the transaction occurred in the source.",
        ),
        created_at: field(UnixTime, "The timestamp of transaction creation."),
        resource_version: field(Optional(Long), "Version number of this resource."),
        linked_omnichannel_subscriptions: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                omnichannel_subscription_id: field(
                  Optional(Schema.String),
                  "The id of a linked omnichannel_subscription.",
                ),
              }),
            ),
          ),
          "A list of omnichannel_subscription objects linked to this transaction.",
        ),
        linked_omnichannel_one_time_orders: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                omnichannel_one_time_order_id: field(
                  Optional(Schema.String),
                  "The id of a linked omnichannel_one_time_order.",
                ),
              }),
            ),
          ),
          "A list of omnichannel_one_time_order objects linked to this transaction.",
        ),
      }),
    ),
    "Refers to the record created when a customer makes their first purchase.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const SubscriptionSchema = Schema.Struct({ ...SubscriptionFields, _af_deleted: deleted })
  .annotate({ description: "Subscriptions, with their items, discounts and contract term." })
  .pipe(Iceberg.identifier("id"));

export const UsageSchema = Schema.Struct(UsageFields)
  .annotate({ description: "Metered usage recorded against subscriptions." })
  .pipe(Iceberg.identifier("id"));

export const UnbilledChargeSchema = Schema.Struct({ ...UnbilledChargeFields, readAt })
  .annotate({ description: "Charges not yet invoiced." })
  .pipe(Iceberg.identifier("id"));

export const GiftSchema = Schema.Struct({ ...GiftFields, readAt })
  .annotate({ description: "Gift subscriptions, with the gifter and receiver." })
  .pipe(Iceberg.identifier("id"));

export const OmnichannelSubscriptionSchema = Schema.Struct(OmnichannelSubscriptionFields)
  .annotate({ description: "Subscriptions bought through the Apple App Store or Google Play." })
  .pipe(Iceberg.identifier("id"));
