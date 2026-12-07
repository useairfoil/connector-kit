import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, StringId, Timestamp } from "./shared";

export const ItAssetFields = {
  id: field(Schema.String, "ID."),
  grade: field(Schema.String, "Condition grade of the asset: `A`, `B`, `C`, `D`, `F`, `NEW`."),
  status: field(Schema.String, "Current state of the asset."),
  product: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      name: field(Schema.String, "Product name."),
      brand: field(Schema.String, "Product brand."),
      category: field(Schema.String, "Product category."),
    }),
    "Product details.",
  ),
  location: field(
    Schema.String,
    "Current location type of the asset: `AT_WAREHOUSE`, `CLEARANCE_WAREHOUSE`, `DEEL_WAREHOUSE`, `ORGANIZATION_WAREHOUSE`, `SUPPLIER`, `WITH_COURIER`, `WITH_USER`, `WRITE_OFF`.",
  ),
  ownership: field(
    Schema.Struct({
      name: field(Schema.String, "Asset owner name."),
      type: field(Schema.String, "Asset owner type: `DEEL`, `ORGANIZATION`."),
    }),
    "Asset owner.",
  ),
  public_id: field(Schema.String, "Display reference of the asset."),
  created_at: field(Timestamp, "Creation timestamp of the asset."),
  updated_at: field(Timestamp, "Last update timestamp of the asset."),
  assigned_user: field(
    Schema.NullOr(
      Schema.Struct({
        emails: field(Schema.Array(Schema.String), "Array of user email addresses."),
        address: field(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            city: field(Schema.NullOr(Schema.String), "City name."),
            type: field(
              Schema.String,
              "Type of the address: `BILLING`, `COLLECTION`, `DELIVERY`, `ENTITY`, `PARTIAL`, `PII`, `SUPPLIER`.",
            ),
            line1: field(Schema.NullOr(Schema.String), "Address line 1."),
            line2: field(Schema.NullOr(Schema.String), "Address line 2."),
            state: field(Schema.NullOr(Schema.String), "State code or name."),
            country: field(Schema.String, "Country code."),
            is_valid: field(Schema.Boolean, "Whether the address passes validation."),
            post_code: field(Schema.NullOr(Schema.String), "Post code."),
            phone_number: field(Schema.NullOr(Schema.String), "Phone number."),
            date_of_birth: field(
              Schema.NullOr(Schema.String),
              "Date of birth (applicable for some address types).",
            ),
            delivery_instructions: field(
              Schema.NullOr(Schema.String),
              "Special instructions for deliveries.",
            ),
          }),
          "User address details.",
        ),
        last_name: field(Schema.String, "Last name of the user."),
        first_name: field(Schema.String, "First name of the user."),
        hris_profile_id: field(Schema.String, "ID of the HRIS profile of the assigned user."),
      }),
    ),
    "Details of the user with asset possession.",
  ),
  purchase_date: field(Schema.NullOr(Schema.String), "Purchase date of the asset."),
  serial_number: field(Schema.NullOr(Schema.String), "Asset serial number."),
  purchase_value: field(
    Schema.NullOr(
      Schema.Struct({
        amount: field(Schema.String, "Amount."),
        currency: field(Schema.String, "Three-letter currency code for the price."),
      }),
    ),
    "Purchase value of the asset.",
  ),
  keyboard_layout: field(
    Schema.NullOr(Schema.String),
    "Keyboard layout of the asset, null when none is recorded.",
  ),
  operating_system: field(
    Schema.NullOr(Schema.String),
    "Operating system of the asset, null when none is recorded.",
  ),
  assigned_warehouse: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        name: field(Schema.String, "Warehouse or storage location name."),
        address: field(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            city: field(Schema.NullOr(Schema.String), "City name."),
            type: field(
              Schema.String,
              "Type of the address: `BILLING`, `COLLECTION`, `DELIVERY`, `ENTITY`, `PARTIAL`, `PII`, `SUPPLIER`.",
            ),
            line1: field(Schema.NullOr(Schema.String), "Address line 1."),
            line2: field(Schema.NullOr(Schema.String), "Address line 2."),
            state: field(Schema.NullOr(Schema.String), "State code or name."),
            country: field(Schema.String, "Country code."),
            is_valid: field(Schema.Boolean, "Whether the address passes validation."),
            post_code: field(Schema.NullOr(Schema.String), "Post code."),
            phone_number: field(Schema.NullOr(Schema.String), "Phone number."),
            date_of_birth: field(
              Schema.NullOr(Schema.String),
              "Date of birth (applicable for some address types).",
            ),
            delivery_instructions: field(
              Schema.NullOr(Schema.String),
              "Special instructions for deliveries.",
            ),
          }),
          "Warehouse address details.",
        ),
        ownership: field(Schema.String, "Warehouse ownership type: `DEEL`, `ORGANIZATION`."),
        public_id: field(Schema.String, "Display reference of the warehouse."),
        warehouse_type: field(
          Schema.String,
          "Warehouse type: `CLEARANCE`, `DEEL`, `ORGANIZATION`.",
        ),
      }),
    ),
    "Details of the warehouse with asset possession.",
  ),
};

export const ItAssetSchema = Schema.Struct({ ...ItAssetFields, readAt })
  .annotate({ description: "IT assets, such as laptops, and who has them." })
  .pipe(Iceberg.identifier("id"));

export const ItOrderFields = {
  id: field(Schema.String, "ID."),
  user: field(
    Schema.NullOr(
      Schema.Struct({
        emails: field(Schema.Array(Schema.String), "Array of user email addresses."),
        address: field(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            city: field(Schema.NullOr(Schema.String), "City name."),
            type: field(
              Schema.String,
              "Type of the address: `BILLING`, `COLLECTION`, `DELIVERY`, `ENTITY`, `PARTIAL`, `PII`, `SUPPLIER`.",
            ),
            line1: field(Schema.NullOr(Schema.String), "Address line 1."),
            line2: field(Schema.NullOr(Schema.String), "Address line 2."),
            state: field(Schema.NullOr(Schema.String), "State code or name."),
            country: field(Schema.String, "Country code."),
            is_valid: field(Schema.Boolean, "Whether the address passes validation."),
            post_code: field(Schema.NullOr(Schema.String), "Post code."),
            phone_number: field(Schema.NullOr(Schema.String), "Phone number."),
            date_of_birth: field(
              Schema.NullOr(Schema.String),
              "Date of birth (applicable for some address types).",
            ),
            delivery_instructions: field(
              Schema.NullOr(Schema.String),
              "Special instructions for deliveries.",
            ),
          }),
          "User address details.",
        ),
        last_name: field(Schema.String, "Last name of the user."),
        first_name: field(Schema.String, "First name of the user."),
        hris_profile_id: field(Schema.String, "ID of the HRIS profile of the assigned user."),
      }),
    ),
    "Details of the user with asset possession.",
  ),
  status: field(Schema.String, "Order status: `APPROVED`, `CANCELLED`, `DECLINED`, `REQUESTED`."),
  public_id: field(Schema.String, "Display reference of the order."),
  created_at: field(Timestamp, "Creation timestamp of the order."),
  updated_at: field(Timestamp, "Last update timestamp of the order."),
  order_items: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        status: field(
          Schema.String,
          "Status of the order item: `AWAITING_PAYMENT`, `CANCELLED`, `COMPLETED`, `PLACED`, `PROCESSING`, `READY_TO_SHIP`, `SHIPPED`.",
        ),
        product: field(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            name: field(Schema.String, "Product name."),
            brand: field(Schema.String, "Product brand."),
            category: field(Schema.String, "Product category."),
          }),
          "Product details.",
        ),
        created_at: field(Timestamp, "Creation timestamp of the order item."),
        is_approved: field(Schema.Boolean, "Is the order item approved."),
        pricing_details: field(
          Schema.Struct({
            asset_price: field(Schema.optionalKey(Json), "Price of the order item."),
            storefront_fee: field(
              Schema.optionalKey(Json),
              "Storefront fee associated with the order item.",
            ),
            acquisition_type: field(
              Schema.String,
              "Acquisition type of the order item: `PURCHASE`, `RENTAL`, `REUSE`.",
            ),
          }),
          "Order item pricing details.",
        ),
        is_express_delivery_requested: field(
          Schema.Boolean,
          "Is express delivery requested for the order item.",
        ),
      }),
    ),
    "Order's items details.",
  ),
};

export const ItOrderSchema = Schema.Struct({ ...ItOrderFields, readAt })
  .annotate({ description: "IT equipment orders." })
  .pipe(Iceberg.identifier("id"));

export const CountryFields = {
  code: field(Schema.String, "ISO 3166-1 alpha-2 country code."),
  name: field(Schema.String, "Official name of the country."),
  states: field(
    Schema.Array(
      Schema.Struct({
        code: field(Schema.String, "Code representing the sub-territory (e.g., state or region)."),
        name: field(Schema.String, "Name of the sub-territory (e.g., state or region)."),
      }),
    ),
    "List of sub-territories within the country.",
  ),
  state_type: field(
    Schema.NullOr(Schema.String),
    "Designation for sub-territories within the country, such as 'state', 'province', 'prefecture', or 'region'.",
  ),
  eor_support: field(
    Schema.Boolean,
    "Whether Deel provides Employer of Record (EoR) support in this country.",
  ),
  visa_support: field(
    Schema.Boolean,
    "Whether Deel provides visa support for employees being hired in this country.",
  ),
  default_currency: field(Schema.String, "Indicates the default currency 3-letter ISO code."),
};

export const CountrySchema = Schema.Struct({ ...CountryFields, readAt })
  .annotate({
    description: "Countries Deel supports, and what it offers in each.",
  })
  .pipe(Iceberg.identifier("code"));

export const CurrencyFields = {
  code: field(Schema.String, "ISO 4217 three-letter currency code."),
  name: field(Optional(Schema.String), "Name of the currency."),
};

export const CurrencySchema = Schema.Struct({ ...CurrencyFields, readAt })
  .annotate({ description: "Currencies Deel uses." })
  .pipe(Iceberg.identifier("code"));

export const JobTitleFields = {
  id: field(Long, "Identifier of the job title."),
  name: field(Schema.String, "Job title."),
};

export const JobTitleSchema = Schema.Struct({ ...JobTitleFields, readAt })
  .annotate({ description: "Job titles Deel knows." })
  .pipe(Iceberg.identifier("id"));

export const SeniorityFields = {
  id: field(Long, "Unique identifier for the seniority level."),
  name: field(
    Schema.String,
    "Name of the seniority level, e.g., 'Mid (Individual Contributor Level 2)'.",
  ),
  level: field(
    Optional(Schema.Finite),
    "Hierarchical level of seniority, where higher numbers indicate greater seniority.",
  ),
};

export const SenioritySchema = Schema.Struct({ ...SeniorityFields, readAt })
  .annotate({ description: "Seniority levels Deel knows." })
  .pipe(Iceberg.identifier("id"));

export const ContractTerminationReasonFields = {
  id: field(Schema.String, "ID."),
  name: field(Schema.String, "Display text for the termination reason that can be shown to users."),
  frequency: field(
    Schema.String,
    "How commonly this reason is used: `COMMON`, `MOST_COMMON`, `LESS_COMMON`.",
  ),
  created_at: field(Timestamp, "Time the termination reason was created."),
  updated_at: field(Timestamp, "Time the termination reason was last updated."),
};

export const ContractTerminationReasonSchema = Schema.Struct({
  ...ContractTerminationReasonFields,
  readAt,
})
  .annotate({ description: "Reasons for ending a contract." })
  .pipe(Iceberg.identifier("id"));

export const ContractTemplateFields = {
  id: field(StringId, "ID."),
  title: field(Schema.String, "Title of a contract template."),
};

export const ContractTemplateSchema = Schema.Struct({ ...ContractTemplateFields, readAt })
  .annotate({ description: "Contract templates of the organization." })
  .pipe(Iceberg.identifier("id"));

export const PaymentPolicyFields = {
  id: field(Schema.String, "Public ID (UUID) of the payment policy."),
  name: field(Schema.String, "Name of the payment policy."),
  scale: field(
    Schema.String,
    "Payment cycle frequency: `WEEKLY`, `MONTHLY`, `BIWEEKLY`, `SEMIMONTHLY`, `CALENDAR_MONTH`.",
  ),
  end_day: field(Schema.Int, "Day the billing cycle ends."),
  due_days: field(Schema.Int, "Number of days after cycle end before payment is released."),
  due_type: field(
    Schema.String,
    "How the payment due date is calculated relative to cycle end: `REGULAR`, `WITHIN_MONTH`, `AFTER_MONTH`, `BEFORE_CYCLE_END`.",
  ),
  end_type: field(
    Schema.String,
    "How end_day is interpreted: `DAY_OF_WEEK`, `DAY_OF_LAST_WEEK`, `DAY_OF_MONTH`.",
  ),
  description: field(Optional(Schema.String), "Description of the payment policy."),
  end_week_parity: field(Optional(Schema.String), "Week parity constraint for biweekly cycles."),
  semimonthly_first_day: field(
    Optional(Schema.Int),
    "First payment day of the month for semimonthly cycles.",
  ),
  semimonthly_second_day: field(
    Optional(Schema.Int),
    "Second payment day of the month for semimonthly cycles.",
  ),
  should_pay_before_weekends: field(
    Schema.Boolean,
    "Whether payment is moved earlier when the due date falls on a weekend.",
  ),
};

export const PaymentPolicySchema = Schema.Struct({ ...PaymentPolicyFields, readAt })
  .annotate({ description: "Payment policies: when contractor work is invoiced and paid." })
  .pipe(Iceberg.identifier("id"));

export const ItPolicyFields = {
  id: field(Schema.String, "ID."),
  name: field(Schema.String, "Policy name."),
  is_default: field(
    Schema.Boolean,
    "Whether this is the organization's default policy, applied to workers not explicitly assigned to another one.",
  ),
};

export const ItPolicySchema = Schema.Struct({ ...ItPolicyFields, readAt })
  .annotate({ description: "IT hardware policies." })
  .pipe(Iceberg.identifier("id"));
