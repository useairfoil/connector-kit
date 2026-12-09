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

export const ItemFields = {
  id: field(Schema.String, "The identifier for the item."),
  name: field(Schema.String, "A unique display name for the item."),
  external_name: field(Optional(Schema.String), "A unique display name for the item."),
  description: field(Optional(Schema.String), "Description of the item."),
  status: field(Optional(Schema.String), "The status of the item."),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when the item was last updated."),
  item_family_id: field(
    Optional(Schema.String),
    "The id of the Item family that the item belongs to.",
  ),
  type: field(Schema.String, "The type of the item."),
  is_shippable: field(Optional(Schema.Boolean), "Indicates that the item is a physical product."),
  is_giftable: field(
    Schema.Boolean,
    "Specifies if gift subscriptions can be created for this item.",
  ),
  redirect_url: field(
    Optional(Schema.String),
    "If enabled_for_checkout, then the URL to be redirected to once the checkout is complete.",
  ),
  enabled_for_checkout: field(Schema.Boolean, "Allow the plan to subscribed to via Checkout."),
  enabled_in_portal: field(
    Schema.Boolean,
    "Allow customers to change their subscription to this plan via the Self-Serve Portal.",
  ),
  included_in_mrr: field(
    Optional(Schema.Boolean),
    "The item is included in MRR calculations for your site.",
  ),
  item_applicability: field(
    Optional(Schema.String),
    "Indicates which addon-items and charge-items can be applied to the item.",
  ),
  gift_claim_redirect_url: field(
    Optional(Schema.String),
    "The URL to redirect to once the gift has been claimed by the receiver.",
  ),
  unit: field(Optional(Schema.String), "The unit of measure for a quantity-based item."),
  metered: field(Schema.Boolean, "Specifies whether the item undergoes metered billing."),
  usage_calculation: field(
    Optional(Schema.String),
    "How the quantity is calculated from usage data for the item prices belonging to this item.",
  ),
  is_percentage_pricing: field(
    Optional(Schema.Boolean),
    "Indicates whether the pricing is percentage-based.",
  ),
  archived_at: field(Optional(UnixTime), "Timestamp indicating when this item was archived."),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  metadata: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the item.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this item.",
  ),
  applicable_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(
            Optional(Schema.String),
            "Id of the addon-item or plan-item that can be applied to the plan-item.",
          ),
        }),
      ),
    ),
    "The list of addons and charges that are allowed to be applied to the plan.",
  ),
  bundle_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          item_id: field(
            Schema.String,
            "The ID of the item(plan, addon, or charge) associated with this bundle.",
          ),
          item_type: field(Optional(Schema.String), "Type of item."),
          quantity: field(
            Optional(Schema.Int),
            "Quantity of the item(plan, addon, and charge) associated with the bundle.",
          ),
          price_allocation: field(
            Optional(Schema.Finite),
            "Price allocation of the item(plan, addon, and charge) associated with the bundle.",
          ),
        }),
      ),
    ),
    "The list of items(plans, addons, and charges) added to the bundle plan.",
  ),
  bundle_configuration: field(
    Optional(
      Schema.Struct({
        type: field(Optional(Schema.String), "Type of the bundle."),
      }),
    ),
    "This attribute holds additional information about the bundle item.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const ItemPriceFields = {
  id: field(Schema.String, "The identifier for the item price."),
  name: field(
    Schema.String,
    "A unique display name for the item price in the Chargebee UI. If external_name is not provided.",
  ),
  item_family_id: field(Optional(Schema.String), "Id of the item_family."),
  item_id: field(Optional(Schema.String), "The id of the item that the item price belongs to."),
  description: field(Optional(Schema.String), "Description of the item price."),
  status: field(Optional(Schema.String), "The status of the item price."),
  external_name: field(
    Optional(Schema.String),
    "The name of the item price used in customer-facing pages and documents.",
  ),
  price_variant_id: field(
    Optional(Schema.String),
    "An immutable unique identifier of a price variant.",
  ),
  price_ramp_id: field(Optional(Schema.String), "Price ramp id."),
  proration_type: field(
    Optional(Schema.String),
    "How changes in the middle of a term are prorated for this item price.",
  ),
  pricing_model: field(Schema.String, "The pricing scheme for this item price."),
  price: field(Optional(Long), "The cost of the item price when the pricing model is flat_fee."),
  price_in_decimal: field(
    Optional(Schema.String),
    "The price of the item when the pricing_model is flat_fee.",
  ),
  period: field(
    Optional(Schema.Int),
    "When the item type is plan: The billing period of the plan in period_units.",
  ),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format ) for the item price."),
  period_unit: field(Optional(Schema.String), "The unit of time for period."),
  trial_period: field(Optional(Schema.Int), "The trial period of the plan in trial_period_unit s."),
  trial_period_unit: field(Optional(Schema.String), "The unit of time for trial_period."),
  trial_end_action: field(
    Optional(Schema.String),
    "Applicable only when End-of-trial Action has been enabled for the site.",
  ),
  shipping_period: field(Optional(Schema.Int), "Defines the shipping frequency."),
  shipping_period_unit: field(
    Optional(Schema.String),
    "Defines the shipping frequency in association with shipping period.",
  ),
  billing_cycles: field(
    Optional(Schema.Int),
    "The default number of billing cycles a subscription to the plan must run.",
  ),
  free_quantity: field(
    Schema.Int,
    "Free quantity the subscriptions of this plan item_price will have.",
  ),
  free_quantity_in_decimal: field(
    Optional(Schema.String),
    "The quantity of the item that is available free-of-charge, represented in decimal.",
  ),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this item price was last updated.",
  ),
  created_at: field(UnixTime, "Timestamp indicating when this item price was created."),
  usage_accumulation_reset_frequency: field(
    Optional(Schema.String),
    "Specifies the frequency at which the usage counter needs to be reset.",
  ),
  archived_at: field(Optional(UnixTime), "Timestamp indicating when this item price was archived."),
  invoice_notes: field(
    Optional(Schema.String),
    "A customer-facing note added to all invoices associated with this API resource.",
  ),
  is_taxable: field(Optional(Schema.Boolean), "Specifies whether taxes apply to this item price."),
  metadata: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the item price.",
  ),
  item_type: field(Optional(Schema.String), "Type of item."),
  show_description_in_invoices: field(
    Optional(Schema.Boolean),
    "Whether the item price's description should be shown on invoice PDFs.",
  ),
  show_description_in_quotes: field(
    Optional(Schema.Boolean),
    "Whether the item price's description should be shown on quote PDFs.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this item_family.",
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
          price: field(
            Long,
            "The per-unit price for the tier when the pricing_model is tiered or volume.",
          ),
          starting_unit_in_decimal: field(Optional(Schema.String), "Starting unit in decimal."),
          ending_unit_in_decimal: field(Optional(Schema.String), "Ending unit in decimal."),
          price_in_decimal: field(Optional(Schema.String), "Price in decimal."),
          pricing_type: field(Optional(Schema.String), "Pricing type for the tier."),
          package_size: field(
            Optional(Schema.Int),
            "Package size for the tier when pricing type is package.",
          ),
        }),
      ),
    ),
    "List of quantity-based pricing tiers for the item price.",
  ),
  tax_detail: field(
    Optional(
      Schema.Struct({
        tax_profile_id: field(Optional(Schema.String), "The tax profile of the item price."),
        avalara_sale_type: field(
          Optional(Schema.String),
          "Indicates the Avalara sale type for the item price.",
        ),
        avalara_transaction_type: field(
          Optional(Schema.Int),
          "Indicates the Avalara transaction type for the item price.",
        ),
        avalara_service_type: field(
          Optional(Schema.Int),
          "Indicates the Avalara service type for the item price.",
        ),
        avalara_tax_code: field(
          Optional(Schema.String),
          "The Avalara tax codes for the item price.",
        ),
        hsn_code: field(
          Optional(Schema.String),
          "The HSN code to which the item is mapped for calculating the customer's tax in India.",
        ),
        taxjar_product_code: field(
          Optional(Schema.String),
          "The TaxJar product code for the item price.",
        ),
      }),
    ),
    "The tax details for the item price.",
  ),
  tax_providers_fields: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          provider_name: field(Schema.String, "Name of the tax provider currently supported."),
          field_id: field(
            Schema.String,
            "Field id of the attribute which tax vendor has provided while getting onboarded with us.",
          ),
          field_value: field(Schema.String, "The value of the corresponding tax field."),
        }),
      ),
    ),
    "List of vendor specific tax related information.",
  ),
  accounting_detail: field(
    Optional(
      Schema.Struct({
        sku: field(
          Optional(Schema.String),
          "This maps to the sku or product name in the accounting integration.",
        ),
        accounting_code: field(
          Optional(Schema.String),
          "The identifier of the chart of accounts under which the item price falls in the accounting system.",
        ),
        accounting_category1: field(
          Optional(Schema.String),
          "Used exclusively with the following accounting integrations.",
        ),
        accounting_category2: field(
          Optional(Schema.String),
          "Used exclusively with the following accounting integrations.",
        ),
        accounting_category3: field(
          Optional(Schema.String),
          "Used exclusively with the following accounting integrations.",
        ),
        accounting_category4: field(
          Optional(Schema.String),
          "Used exclusively with the following accounting integrations.",
        ),
      }),
    ),
    "Accounting integration details.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const ItemFamilyFields = {
  id: field(Schema.String, "The identifier for the item family."),
  name: field(Schema.String, "A unique display name for the item family."),
  description: field(Optional(Schema.String), "Description of the item family."),
  status: field(Optional(Schema.String), "Status of the item family."),
  updated_at: field(Optional(UnixTime), "When the item family was last updated."),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this item_family.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const PriceVariantFields = {
  id: field(Schema.String, "The unique and immutable identifier of the price variant."),
  name: field(Schema.String, "A unique name of the price variant."),
  external_name: field(Optional(Schema.String), "A unique display name for the price variant."),
  variant_group: field(
    Optional(Schema.String),
    "The variant_group organizes similar price_variants to optimize strategies such as bundling, geo-based pricing experiments.",
  ),
  description: field(Optional(Schema.String), "Description of the price variant."),
  status: field(Optional(Schema.String), "Status of a price variant."),
  created_at: field(UnixTime, "Timestamp indicating when this price variant is created."),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this price variant was last updated.",
  ),
  archived_at: field(
    Optional(UnixTime),
    "Timestamp indicating when this price variant was archived.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this price_variant.",
  ),
  attributes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(Schema.String, "Attribute name."),
          value: field(Schema.String, "Attribute value."),
        }),
      ),
    ),
    "The list of price variant attribute values.",
  ),
  resource_version: version,
  custom_fields: customFields,
};

export const PriceRampFields = {
  id: field(Schema.String, "A unique and immutable ID for the price ramp."),
  item_price_id: field(
    Schema.String,
    "The ID of the item price whose price changes according to this ramp.",
  ),
  status: field(Schema.String, "The current status of the price ramp."),
  created_at: field(
    UnixTime,
    "Timestamp (UTC, in seconds) indicating when this price ramp was created.",
  ),
  updated_at: field(
    Optional(UnixTime),
    "Timestamp (UTC, in seconds) indicating when this price ramp was last updated.",
  ),
  archived_at: field(
    Optional(UnixTime),
    "Timestamp (UTC, in seconds) indicating when this price ramp was archived.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this price_ramp.",
  ),
  ramp_intervals: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          starting_billing_cycle: field(
            Schema.Int,
            "The billing cycle at which this interval begins.",
          ),
          ending_billing_cycle: field(
            Optional(Schema.Int),
            "The billing cycle at which this interval ends.",
          ),
          apply_catalog_price: field(
            Optional(Schema.Boolean),
            "Indicates that the catalog price of the item price applies for this interval instead of an overridden ramp price.",
          ),
          price: field(
            Optional(Long),
            "The price that applies for this interval, in the minor unit of the currency.",
          ),
          price_in_decimal: field(
            Optional(Schema.String),
            "The price that applies for this interval, in the major (decimal) unit of the currency.",
          ),
        }),
      ),
    ),
    "The ordered list of intervals that make up the price ramp.",
  ),
  resource_version: version,
};

export const ProductFields = {
  id: field(Schema.String, "The immutable unique identifier of the product."),
  name: field(Schema.String, "A unique display name for the product."),
  external_name: field(
    Schema.String,
    "This is a unique name appears for each product to the end user.",
  ),
  description: field(Optional(Schema.String), "Description of the product."),
  has_variant: field(Schema.Boolean, "Whether the product has variants or not."),
  status: field(Schema.String, "Status of the product."),
  shippable: field(Schema.Boolean, "Whether a product is shippable or not."),
  sku: field(
    Optional(Schema.String),
    "A unique identifier code a seller assigns to each product or item.",
  ),
  created_at: field(UnixTime, "Timestamp when the product was created."),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when this product was last updated."),
  metadata: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the product.",
  ),
  options: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "The identifier of an option."),
          name: field(Optional(Schema.String), "Name of the option."),
          values: field(Optional(Json), "List of values for the option."),
          default_value: field(Optional(Schema.String), "Default value for the option."),
          type: field(Optional(Schema.String), "Type of options."),
        }),
      ),
    ),
    "Array of option list which helps in the product variant creation.",
  ),
  resource_version: version,
};

export const AttachedItemFields = {
  id: field(Schema.String, "The unique id for the attached item."),
  parent_item_id: field(Schema.String, "The id of the plan-item to which the item is attached."),
  item_id: field(Schema.String, "The id of the item being attached."),
  type: field(Schema.String, "The type of attachment for the addon."),
  status: field(Optional(Schema.String), "The item state."),
  quantity: field(
    Optional(Schema.Int),
    "The default quantity of the addon to be attached when the quantity is not specified while creating /updating the subscription.",
  ),
  quantity_in_decimal: field(
    Optional(Schema.String),
    "The decimal representation of the quantity of the addon.",
  ),
  billing_cycles: field(
    Optional(Schema.Int),
    "The number of subscription billing cycles for which this item is attached when applied to a subscription.",
  ),
  charge_on_event: field(Optional(Schema.String), "Indicates when the item is charged."),
  charge_once: field(
    Optional(Schema.Boolean),
    "Indicates if the charge-item is to be charged only once or each time the charge_on_event occurs.",
  ),
  created_at: field(UnixTime, "The time at which this attached item was created."),
  updated_at: field(Optional(UnixTime), "The time at which this attached item was last updated."),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this subscription.",
  ),
  resource_version: field(Optional(Millis), "Time of the last change."),
  custom_fields: customFields,
};

export const DifferentialPriceFields = {
  id: field(Schema.String, "A unique and immutable ID for the differential price."),
  item_price_id: field(
    Schema.String,
    "The ID of the item price (addon or charge ) whose price should change according to the plan-item it is applied to.",
  ),
  parent_item_id: field(
    Schema.String,
    "The ID of the plan-item, in relation to which, the differential pricing for the addon or charge is defined.",
  ),
  price: field(Optional(Long), "The differential price."),
  price_in_decimal: field(
    Optional(Schema.String),
    "The price of the item when the pricing_model is flat_fee.",
  ),
  status: field(Optional(Schema.String), "The item family state."),
  updated_at: field(Optional(UnixTime), "Timestamp when this differential price was last updated."),
  created_at: field(UnixTime, "Timestamp at which this differential price was created."),
  modified_at: field(UnixTime, "Timestamp at which this differential price was last modified."),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) of the plan."),
  business_entity_id: field(
    Optional(Schema.String),
    "The unique ID of the business entity of this subscription.",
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
          price: field(
            Long,
            "The per-unit price for the tier when the pricing_model is tiered or volume.",
          ),
          starting_unit_in_decimal: field(Optional(Schema.String), "Starting unit in decimal."),
          ending_unit_in_decimal: field(Optional(Schema.String), "Ending unit in decimal."),
          price_in_decimal: field(Optional(Schema.String), "Price in decimal."),
          pricing_type: field(Optional(Schema.String), "Pricing type for the tier."),
          package_size: field(
            Optional(Schema.Int),
            "Package size for the tier when pricing type is package.",
          ),
        }),
      ),
    ),
    "List of quantity-based pricing tiers for the differential price.",
  ),
  parent_periods: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          period_unit: field(Schema.String, "The unit of time for period."),
          period: field(Optional(Json), "The billing period of the plan in period_unit s."),
        }),
      ),
    ),
    "When item_price_id is a charge-item, you can specify the plan period for which the price applies.",
  ),
  resource_version: field(Optional(Millis), "Time of the last change."),
  custom_fields: customFields,
};

export const FeatureFields = {
  id: field(Schema.String, "A unique and immutable identifier for the feature."),
  name: field(Schema.String, "A case-sensitive unique name for the feature."),
  description: field(Optional(Schema.String), "A brief description of the feature."),
  status: field(Optional(Schema.String), "The current status of the feature."),
  type: field(Optional(Schema.String), "The type of feature."),
  unit: field(
    Optional(Schema.String),
    "For features of type quantity or range, this specifies the unit of measure.",
  ),
  updated_at: field(Optional(UnixTime), "The version number of this resource."),
  created_at: field(UnixTime, "When the feature was created."),
  metered: field(Schema.Boolean, "Indicates if the feature is a metered feature."),
  levels: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(
            Optional(Schema.String),
            "A case-sensitive display name for the entitlement level.",
          ),
          value: field(Schema.String, "The value denoting the entitlement level granted."),
          level: field(
            Schema.Int,
            "This attribute represents the order of the entitlement levels from lowest to highest.",
          ),
          is_unlimited: field(
            Schema.Boolean,
            "When type is quantity or range, this attribute indicates whether the entitlement level corresponds to unlimited units of the feature.",
          ),
        }),
      ),
    ),
    "An ordered list of entitlement levels available for the feature.",
  ),
  resource_version: field(Optional(Millis), "Time of the last change."),
  custom_fields: customFields,
};

export const ItemEntitlementFields = {
  id: field(Schema.String, "A unique identifier for the item_entitlement."),
  item_id: field(Optional(Schema.String), "The id of the item to which this entitlement belongs."),
  item_type: field(
    Optional(Schema.String),
    "The type of the item to which this entitlement belongs.",
  ),
  feature_id: field(
    Optional(Schema.String),
    "The id of the feature towards which this entitlement has been granted.",
  ),
  feature_name: field(
    Optional(Schema.String),
    "The name of the feature towards which this entitlement has been granted.",
  ),
  value: field(
    Optional(Schema.String),
    "The level of entitlement that the item has towards the feature.",
  ),
  name: field(Optional(Schema.String), "The display name for the entitlement level."),
  custom_fields: customFields,
};

export const CurrencyFields = {
  id: field(Schema.String, "Unique identifier of a currency."),
  enabled: field(
    Schema.Boolean,
    "This field mentions whether the foreign currency is active or archived.",
  ),
  forex_type: field(
    Optional(Schema.String),
    "This represents the exchange rate type set for the currency.",
  ),
  currency_code: field(Schema.String, "A three letter currency code."),
  is_base_currency: field(Schema.Boolean, "Check whether this is a base currency or not."),
  manual_exchange_rate: field(
    Optional(Schema.String),
    "This attribute shows the exchange rate in decimal.",
  ),
};

export const BusinessEntityFields = {
  id: field(Schema.String, "A unique and immutable identifier for the business entity."),
  name: field(Schema.String, "A human-friendly name for the business entity."),
  status: field(Schema.String, "Current status of the business entity."),
  created_at: field(UnixTime, "Timestamp when this business entity was created."),
  updated_at: field(Optional(UnixTime), "The time period when the business entity was updated."),
  resource_version: field(Optional(Millis), "Time of the last change."),
  custom_fields: customFields,
};

export const PlanFields = {
  id: field(Schema.String, "A unique ID for your system to identify the plan."),
  name: field(Schema.String, "The display name used in web interface for identifying the plan."),
  invoice_name: field(Optional(Schema.String), "Display name used in invoice."),
  description: field(
    Optional(Schema.String),
    "Description about the plan to show in the hosted pages & customer portal.",
  ),
  price: field(Optional(Long), "The price of the plan."),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) of the plan."),
  period: field(Schema.Int, "Defines billing frequency."),
  period_unit: field(
    Schema.String,
    "Defines billing frequency in association with billing period.",
  ),
  trial_period: field(
    Optional(Schema.Int),
    "The free time window for your customer to try your product.",
  ),
  trial_period_unit: field(Optional(Schema.String), "Time unit for the trial period."),
  trial_end_action: field(
    Optional(Schema.String),
    "Applicable only when End-of-trial Action has been enabled for the site.",
  ),
  pricing_model: field(
    Schema.String,
    "Defines how the recurring charges for the subscription is calculated.",
  ),
  free_quantity: field(Schema.Int, "Free quantity the subscriptions of this plan will have."),
  setup_cost: field(Optional(Long), "One-time setup fee charged as part of the first invoice."),
  status: field(Schema.String, "The plan state."),
  archived_at: field(Optional(UnixTime), "Time at which the plan was moved to archived status."),
  billing_cycles: field(
    Optional(Schema.Int),
    "The number of billing cycles the subscription is active.",
  ),
  redirect_url: field(Optional(Schema.String), "The url to redirect on successful checkout."),
  enabled_in_hosted_pages: field(
    Schema.Boolean,
    "If true, allow checkout through plan specific hosted page URL for this plan.",
  ),
  enabled_in_portal: field(
    Schema.Boolean,
    "If enabled, customers can switch to this plan using the 'Change Subscription' option in the customer portal.",
  ),
  addon_applicability: field(
    Schema.String,
    "Indicates if all or only some addons are applicable with the plan.",
  ),
  tax_code: field(
    Optional(Schema.String),
    "The Avalara tax codes to which items are mapped to should be provided here.",
  ),
  hsn_code: field(
    Optional(Schema.String),
    "The HSN code to which the item is mapped for calculating the customer's tax in India.",
  ),
  taxjar_product_code: field(
    Optional(Schema.String),
    "The TaxJar product codes to which items are mapped to should be provided here.",
  ),
  avalara_sale_type: field(Optional(Schema.String), "Indicates the type of sale carried out."),
  avalara_transaction_type: field(
    Optional(Schema.Int),
    "Indicates the type of product to be taxed.",
  ),
  avalara_service_type: field(
    Optional(Schema.Int),
    "Indicates the type of service for the product to be taxed.",
  ),
  sku: field(
    Optional(Schema.String),
    "The field is used as Product name/code in your third party accounting application.",
  ),
  accounting_code: field(
    Optional(Schema.String),
    "This field is to capture the Account code setup in your Accounting system for integration purposes only.",
  ),
  accounting_category1: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  accounting_category2: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  accounting_category3: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  accounting_category4: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  is_shippable: field(
    Optional(Schema.Boolean),
    "If enabled, charges for this plan/addon will be added to orders.",
  ),
  shipping_frequency_period: field(Optional(Schema.Int), "Defines the shipping frequency."),
  shipping_frequency_period_unit: field(
    Optional(Schema.String),
    "Defines the shipping frequency in association with shipping period.",
  ),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when this plan was last updated."),
  giftable: field(Schema.Boolean, "Specifies if the plan should be gifted or not."),
  claim_url: field(Optional(Schema.String), "The url to redirect on successful claim."),
  free_quantity_in_decimal: field(
    Optional(Schema.String),
    "The quantity of the plan that is available free-of-charge, represented in decimal.",
  ),
  price_in_decimal: field(
    Optional(Schema.String),
    "The price of the plan when the pricing_model is flat_fee.",
  ),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  invoice_notes: field(
    Optional(Schema.String),
    "A customer-facing note added to all invoices associated with this API resource.",
  ),
  taxable: field(Optional(Schema.Boolean), "Specifies whether taxes apply to this plan."),
  tax_profile_id: field(Optional(Schema.String), "Tax profile of the plan."),
  meta_data: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the plan.",
  ),
  show_description_in_invoices: field(
    Optional(Schema.Boolean),
    "Whether the plan.description should be shown on invoice PDFs.",
  ),
  show_description_in_quotes: field(
    Optional(Schema.Boolean),
    "Whether the plan description should be shown on quote PDFs.",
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
          pricing_type: field(Optional(Schema.String), "Pricing type."),
          package_size: field(Optional(Schema.Int), "Package size."),
        }),
      ),
    ),
    "List of tiers for this plan(applicable only if it is tiered/volume/stairtstep pricing).",
  ),
  tax_providers_fields: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          provider_name: field(Schema.String, "Name of the tax provider currently we support."),
          field_id: field(
            Schema.String,
            "Field id of the attribute which tax vendor has provided while getting onboarded with us.",
          ),
          field_value: field(Schema.String, "The value of the corresponding tax field."),
        }),
      ),
    ),
    "List of vendor specific tax related information.",
  ),
  applicable_addons: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Identifier of the addon appplicable to the plan."),
        }),
      ),
    ),
    "List of addons applicable with this plan.",
  ),
  attached_addons: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Identifier of the addon attached with the plan."),
          quantity: field(Schema.Int, "Quantity of the addon."),
          billing_cycles: field(
            Optional(Schema.Int),
            "The number of billing cycles this addon will be attached to the plan.",
          ),
          type: field(Schema.String, "Specifies attachment type of the addon to the plan."),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of the addon.",
          ),
        }),
      ),
    ),
    "Indicates if the addon is attached with the plan as mandatory or recommended.",
  ),
  event_based_addons: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Identifier of the addon."),
          quantity: field(Schema.Int, "Quantity of the addon."),
          on_event: field(Schema.String, "Event on which the addon will be charged."),
          charge_once: field(
            Schema.Boolean,
            "If enabled, the addon will be charged only at the first occurrence of the event.",
          ),
          quantity_in_decimal: field(
            Optional(Schema.String),
            "The decimal representation of the quantity of the addon.",
          ),
        }),
      ),
    ),
    "List of addons that will be charged on occurrence of specific event on subscribing to the plan.",
  ),
  resource_version: field(Optional(Millis), "Time of the last change."),
  custom_fields: customFields,
};

export const AddonFields = {
  id: field(Schema.String, "A unique ID for your system to identify the addon."),
  name: field(Schema.String, "The display name used in web interface for identifying the addon."),
  invoice_name: field(Optional(Schema.String), "Display name used in invoice."),
  description: field(
    Optional(Schema.String),
    "Description about the addon to show in the hosted pages & customer portal.",
  ),
  pricing_model: field(Schema.String, "Defines how the charges for the addons are calculated."),
  charge_type: field(Schema.String, "Type of charge."),
  price: field(
    Optional(Long),
    "Addon price is calculated based on the addon type and charge type.",
  ),
  currency_code: field(Schema.String, "The currency code (ISO 4217 format) of the addon."),
  period: field(Optional(Schema.Int), "Applicable only for recurring-addons."),
  period_unit: field(Schema.String, "Applicable only for recurring-addons."),
  unit: field(Optional(Schema.String), "Specifies the type of quantity."),
  status: field(Schema.String, "Status of the addon."),
  archived_at: field(Optional(UnixTime), "Time at which the plan was moved to archived status."),
  enabled_in_portal: field(
    Schema.Boolean,
    "If enabled, customers can select this addon using the 'Change Subscription' option in the customer portal.",
  ),
  tax_code: field(
    Optional(Schema.String),
    "The Avalara tax codes to which items are mapped to should be provided here.",
  ),
  hsn_code: field(
    Optional(Schema.String),
    "The HSN code to which the item is mapped for calculating the customer's tax in India.",
  ),
  taxjar_product_code: field(
    Optional(Schema.String),
    "The TaxJar product codes to which items are mapped to should be provided here.",
  ),
  avalara_sale_type: field(Optional(Schema.String), "Indicates the type of sale carried out."),
  avalara_transaction_type: field(
    Optional(Schema.Int),
    "Indicates the type of product to be taxed.",
  ),
  avalara_service_type: field(
    Optional(Schema.Int),
    "Indicates the type of service for the product to be taxed.",
  ),
  sku: field(
    Optional(Schema.String),
    "The field is used as Product name/code in your third party accounting application.",
  ),
  accounting_code: field(
    Optional(Schema.String),
    "This field is to capture the Account code setup in your Accounting system for integration purposes only.",
  ),
  accounting_category1: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  accounting_category2: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  accounting_category3: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  accounting_category4: field(
    Optional(Schema.String),
    "Used exclusively with the following accounting integrations.",
  ),
  is_shippable: field(
    Optional(Schema.Boolean),
    "If enabled, charges for this plan/addon will be added to orders.",
  ),
  shipping_frequency_period: field(Optional(Schema.Int), "Defines the shipping frequency."),
  shipping_frequency_period_unit: field(
    Optional(Schema.String),
    "Defines the shipping frequency in association with shipping period.",
  ),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when this addon was last updated."),
  price_in_decimal: field(
    Optional(Schema.String),
    "The price of the addon when the pricing_model is flat_fee.",
  ),
  included_in_mrr: field(
    Optional(Schema.Boolean),
    "The addon is included in MRR calculations for your site.",
  ),
  channel: field(
    Optional(Schema.String),
    "The subscription channel this object originated from and is maintained in.",
  ),
  proration_type: field(
    Optional(Schema.String),
    "Specifies how to manage charges or credits for the addon during a subscription update or estimating a subscription update.",
  ),
  invoice_notes: field(
    Optional(Schema.String),
    "A customer-facing note added to all invoices associated with this API resource.",
  ),
  taxable: field(Optional(Schema.Boolean), "Specifies whether taxes apply to this addon."),
  tax_profile_id: field(Optional(Schema.String), "Tax profile of the addon."),
  meta_data: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the addon.",
  ),
  show_description_in_invoices: field(
    Optional(Schema.Boolean),
    "Whether the addon description should be shown on invoice PDFs.",
  ),
  show_description_in_quotes: field(
    Optional(Schema.Boolean),
    "Whether the addon description should be shown on quote PDFs.",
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
          pricing_type: field(Optional(Schema.String), "Pricing type."),
          package_size: field(Optional(Schema.Int), "Package size."),
        }),
      ),
    ),
    "List of tiers for this addon(applicable only if it is tiered/volume/stairtstep pricing.",
  ),
  tax_providers_fields: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          provider_name: field(Schema.String, "Name of the tax provider currently we support."),
          field_id: field(
            Schema.String,
            "Field id of the attribute which tax vendor has provided while getting onboarded with us.",
          ),
          field_value: field(Schema.String, "The value of the corresponding tax field."),
        }),
      ),
    ),
    "List of vendor specific tax related information.",
  ),
  resource_version: field(Optional(Millis), "Time of the last change."),
  custom_fields: customFields,
};

export const ItemSchema = Schema.Struct({ ...ItemFields, _af_deleted: deleted })
  .annotate({
    description: "Product catalog items: plans, addons and charges (Product Catalog 2.0).",
  })
  .pipe(Iceberg.identifier("id"));

export const ItemPriceSchema = Schema.Struct({ ...ItemPriceFields, _af_deleted: deleted })
  .annotate({
    description: "Prices of items, per currency and billing period (Product Catalog 2.0).",
  })
  .pipe(Iceberg.identifier("id"));

export const ItemFamilySchema = Schema.Struct({ ...ItemFamilyFields, _af_deleted: deleted })
  .annotate({ description: "Groups of items (Product Catalog 2.0)." })
  .pipe(Iceberg.identifier("id"));

export const PriceVariantSchema = Schema.Struct({ ...PriceVariantFields, _af_deleted: deleted })
  .annotate({ description: "Price variants, such as a regional or partner price." })
  .pipe(Iceberg.identifier("id"));

export const PriceRampSchema = Schema.Struct(PriceRampFields)
  .annotate({ description: "Scheduled price changes for item prices." })
  .pipe(Iceberg.identifier("id"));

export const ProductSchema = Schema.Struct({ ...ProductFields, _af_deleted: deleted })
  .annotate({ description: "Products and their options, for product variants." })
  .pipe(Iceberg.identifier("id"));

export const AttachedItemSchema = Schema.Struct({ ...AttachedItemFields, readAt })
  .annotate({ description: "Addons and charges attached to plan items." })
  .pipe(Iceberg.identifier("id"));

export const DifferentialPriceSchema = Schema.Struct({ ...DifferentialPriceFields, readAt })
  .annotate({ description: "Addon prices that depend on the plan price." })
  .pipe(Iceberg.identifier("id"));

export const FeatureSchema = Schema.Struct({ ...FeatureFields, readAt })
  .annotate({ description: "Features used for entitlements." })
  .pipe(Iceberg.identifier("id"));

export const ItemEntitlementSchema = Schema.Struct({ ...ItemEntitlementFields, readAt })
  .annotate({ description: "Feature entitlements granted by items." })
  .pipe(Iceberg.identifier("id"));

export const CurrencySchema = Schema.Struct({ ...CurrencyFields, readAt })
  .annotate({ description: "Currencies enabled on the site." })
  .pipe(Iceberg.identifier("id"));

export const BusinessEntitySchema = Schema.Struct({ ...BusinessEntityFields, readAt })
  .annotate({ description: "Business entities on the site." })
  .pipe(Iceberg.identifier("id"));

export const PlanSchema = Schema.Struct({ ...PlanFields, readAt })
  .annotate({ description: "Plans (Product Catalog 1.0)." })
  .pipe(Iceberg.identifier("id"));

export const AddonSchema = Schema.Struct({ ...AddonFields, readAt })
  .annotate({ description: "Addons (Product Catalog 1.0)." })
  .pipe(Iceberg.identifier("id"));
