import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { customFields, field, Json, Long, Millis, Optional, readAt, UnixTime } from "./shared";

export const CouponFields = {
  id: field(
    Schema.String,
    "Used to uniquely identify the coupon in your website/application and to integrate with Chargebee.",
  ),
  name: field(Schema.String, "The display name used in web interface for identifying the coupon."),
  invoice_name: field(Optional(Schema.String), "Display name used in invoice."),
  discount_type: field(Schema.String, "Specifies the type of discount to be applied."),
  discount_percentage: field(
    Optional(Schema.Finite),
    "The percentage of the original amount that should be deducted from it.",
  ),
  discount_amount: field(Optional(Long), "The value of the deduction."),
  discount_quantity: field(
    Optional(Schema.Int),
    "Specifies the number of free units provided for the item price, without affecting the total quantity sold.",
  ),
  currency_code: field(
    Optional(Schema.String),
    "The currency code (ISO 4217 format ) of the coupon.",
  ),
  duration_type: field(
    Schema.String,
    "Specifies the time duration for which this coupon is attached to the subscription.",
  ),
  valid_from: field(
    Optional(UnixTime),
    "The date from which the coupon can be applied to subscriptions.",
  ),
  valid_till: field(
    Optional(UnixTime),
    "Date upto which the coupon can be applied to new subscriptions.",
  ),
  max_redemptions: field(
    Optional(Schema.Int),
    "Maximum number of times this coupon can be redeemed.",
  ),
  status: field(Optional(Schema.String), "Status of the coupon."),
  apply_on: field(Schema.String, "The amount on the invoice to which the coupon is applied."),
  created_at: field(UnixTime, "Timestamp indicating when this coupon is created."),
  archived_at: field(Optional(UnixTime), "Timestamp indicating when this coupon was archived."),
  updated_at: field(Optional(UnixTime), "Timestamp indicating when this coupon was last updated."),
  period: field(
    Optional(Schema.Int),
    "The duration of time for which the coupon is attached to the subscription, in period_units.",
  ),
  period_unit: field(Optional(Schema.String), "The unit of time for period."),
  redemptions: field(Optional(Schema.Int), "The number of times this coupon has been redeemed."),
  invoice_notes: field(
    Optional(Schema.String),
    "A customer-facing note added to all invoices associated with this API resource.",
  ),
  meta_data: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the coupon.",
  ),
  item_constraints: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          item_type: field(Schema.String, "Item type for which this criteria is applicable for."),
          constraint: field(Schema.String, "Constraint applicable for the item."),
          item_price_ids: field(
            Optional(Json),
            "List of item price ids for which this coupon is applicable.",
          ),
        }),
      ),
    ),
    "The list of item constraints.",
  ),
  item_constraint_criteria: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          item_type: field(Schema.String, "Item type for which this criteria is applicable for."),
          currencies: field(
            Optional(Json),
            "List of currencies (ISO 4217 format ) for which this coupon is applicable.",
          ),
          item_family_ids: field(
            Optional(Json),
            "List of families for which this coupon is applicable.",
          ),
          item_price_periods: field(
            Optional(Json),
            "List of frequencies for which this coupon is applicable.",
          ),
        }),
      ),
    ),
    "The list of item constraint criteria.",
  ),
  accounting_detail: field(
    Optional(
      Schema.Struct({
        sku: field(Optional(Schema.String), "Sku."),
        accounting_code: field(Optional(Schema.String), "Accounting code."),
        accounting_category1: field(Optional(Schema.String), "Accounting category1."),
        accounting_category2: field(Optional(Schema.String), "Accounting category2."),
        accounting_category3: field(Optional(Schema.String), "Accounting category3."),
        accounting_category4: field(Optional(Schema.String), "Accounting category4."),
      }),
    ),
    "Accounting detail.",
  ),
  coupon_constraints: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          entity_type: field(Schema.String, "The resource type for the constraint."),
          type: field(Schema.String, "Type of coupon constraints."),
          value: field(Optional(Schema.String), "The value of the coupon constraint."),
        }),
      ),
    ),
    "List of constraints applicable on the redemption of this coupon.",
  ),
  plan_constraint: field(Optional(Schema.String), "Plans the coupon can be applied to."),
  addon_constraint: field(Optional(Schema.String), "Addons the coupon can be applied to."),
  included_in_mrr: field(
    Optional(Schema.Boolean),
    "The coupon is included in MRR calculations for your site.",
  ),
  plan_ids: field(
    Optional(Schema.Array(Schema.String)),
    "List of plan ids for which this coupon is applicable.",
  ),
  addon_ids: field(
    Optional(Schema.Array(Schema.String)),
    "List of addon ids for which this coupon is applicable.",
  ),
  resource_version: field(Optional(Millis), "Time of the last change."),
  custom_fields: customFields,
};

export const CouponSetFields = {
  id: field(Schema.String, "Uniquely identifies a coupon_set."),
  coupon_id: field(Schema.String, "Coupon id linked to coupon set."),
  name: field(Schema.String, "Name of the coupon set."),
  total_count: field(Optional(Schema.Int), "No of coupon codes present in coupon set."),
  redeemed_count: field(Optional(Schema.Int), "No of redeemed codes."),
  archived_count: field(Optional(Schema.Int), "No of archived codes."),
  meta_data: field(
    Optional(Json),
    "A collection of key-value pairs that provides extra information about the coupon set.",
  ),
};

export const CouponCodeFields = {
  code: field(Schema.String, "Unique coupon code that can be redeemed only once."),
  status: field(Schema.String, "Status of the coupon code."),
  coupon_id: field(Schema.String, "Id of the main coupon resource."),
  coupon_set_id: field(Schema.String, "Uniquely identifies a coupon_set."),
  coupon_set_name: field(
    Schema.String,
    "Coupon set name to which this coupon code would be grouped under.",
  ),
};

export const CouponSchema = Schema.Struct({ ...CouponFields, readAt })
  .annotate({ description: "Coupons and their discount rules." })
  .pipe(Iceberg.identifier("id"));

export const CouponSetSchema = Schema.Struct({ ...CouponSetFields, readAt })
  .annotate({ description: "Sets of coupon codes." })
  .pipe(Iceberg.identifier("id"));

export const CouponCodeSchema = Schema.Struct({ ...CouponCodeFields, readAt })
  .annotate({ description: "Coupon codes and whether they were redeemed." })
  .pipe(Iceberg.identifier("code"));
