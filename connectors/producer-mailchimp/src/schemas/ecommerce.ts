import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, readAt, Timestamp } from "./shared";

const storeId = field(Schema.String, "Store in `stores`.");

const address = {
  address1: field(Optional(Schema.String), "Street address."),
  address2: field(Optional(Schema.String), "Second address line."),
  city: field(Optional(Schema.String), "City."),
  province: field(Optional(Schema.String), "State or province."),
  province_code: field(Optional(Schema.String), "State or province code."),
  postal_code: field(Optional(Schema.String), "Postal code."),
  country: field(Optional(Schema.String), "Country."),
  country_code: field(Optional(Schema.String), "Two-letter country code."),
};

const orderAddress = field(
  Schema.optional(
    Schema.Struct({
      name: field(Optional(Schema.String), "Name."),
      ...address,
      phone: field(Optional(Schema.String), "Phone."),
      company: field(Optional(Schema.String), "Company."),
    }),
  ),
  "Address.",
);

const customerRef = field(
  Schema.Struct({
    id: field(Schema.String, "Customer in `customers`."),
    email_address: field(Optional(Schema.String), "Email."),
  }),
  "Customer.",
);

export const StoreFields = {
  id: field(Schema.String, "Store ID."),
  list_id: field(Schema.String, "Audience in `lists`."),
  name: field(Schema.String, "Name."),
  platform: field(Optional(Schema.String), "Shop platform."),
  domain: field(Optional(Schema.String), "Domain."),
  is_syncing: field(Schema.Boolean, "Whether the store is syncing, which pauses automations."),
  email_address: field(Optional(Schema.String), "Email."),
  currency_code: field(Schema.String, "Currency."),
  money_format: field(Optional(Schema.String), "Money symbol, such as `$`."),
  primary_locale: field(Optional(Schema.String), "Locale, such as `en`."),
  timezone: field(Optional(Schema.String), "Time zone."),
  phone: field(Optional(Schema.String), "Phone."),
  address: field(Schema.optional(Schema.Struct(address)), "Address."),
  connected_site: field(
    Schema.optional(
      Schema.Struct({
        site_foreign_id: field(Schema.String, "Site in `connected_sites`."),
      }),
    ),
    "Connected site.",
  ),
  automations: field(Schema.optional(Json), "Store automations and their status, as JSON."),
  list_is_active: field(Schema.Boolean, "Whether the audience still exists."),
  created_at: field(Timestamp, "Time it was created."),
  updated_at: field(Timestamp, "Time it changed."),
};

export const StoreSchema = Schema.Struct({ ...StoreFields, readAt })
  .annotate({ description: "E-commerce stores connected to the account." })
  .pipe(Iceberg.identifier("id"));

export const ConnectedSiteFields = {
  foreign_id: field(Schema.String, "Site ID."),
  store_id: field(Optional(Schema.String), "Store in `stores`."),
  platform: field(Optional(Schema.String), "Platform."),
  domain: field(Schema.String, "Domain."),
  is_pixel_enabled: field(Schema.optional(Schema.Boolean), "Whether the tracking pixel is on."),
  created_at: field(Timestamp, "Time it was connected."),
  updated_at: field(Timestamp, "Time it changed."),
};

export const ConnectedSiteSchema = Schema.Struct({ ...ConnectedSiteFields, readAt })
  .annotate({ description: "Websites connected to Mailchimp." })
  .pipe(Iceberg.identifier("foreign_id"));

export const CustomerFields = {
  id: field(Schema.String, "Customer ID. Unique inside the store."),
  email_address: field(Optional(Schema.String), "Email."),
  sms_phone_number: field(Optional(Schema.String), "SMS phone."),
  opt_in_status: field(Schema.Boolean, "Whether the customer opted in to email."),
  company: field(Optional(Schema.String), "Company."),
  first_name: field(Optional(Schema.String), "First name."),
  last_name: field(Optional(Schema.String), "Last name."),
  orders_count: field(Schema.Int, "Orders."),
  total_spent: field(Schema.Finite, "Total spent."),
  address: field(Schema.optional(Schema.Struct(address)), "Address."),
  created_at: field(Timestamp, "Time it was created."),
  updated_at: field(Timestamp, "Time it changed."),
};

export const CustomerSchema = Schema.Struct({
  key: field(Schema.String, "Store ID and customer ID."),
  store_id: storeId,
  ...CustomerFields,
  readAt,
})
  .annotate({ description: "Store customers." })
  .pipe(Iceberg.identifier("key"));

export const VariantFields = {
  id: field(Schema.String, "Variant ID."),
  title: field(Schema.String, "Title."),
  url: field(Optional(Schema.String), "Link."),
  sku: field(Optional(Schema.String), "SKU."),
  price: field(Optional(Schema.Finite), "Price."),
  inventory_quantity: field(Optional(Schema.Int), "Stock."),
  image_url: field(Optional(Schema.String), "Image link."),
  backorders: field(Optional(Schema.String), "Backorder setting."),
  visibility: field(Optional(Schema.String), "Visibility."),
  created_at: field(Schema.optional(Timestamp), "Time it was created."),
  updated_at: field(Schema.optional(Timestamp), "Time it changed."),
};

export const ImageFields = {
  id: field(Schema.String, "Image ID."),
  url: field(Schema.String, "Image link."),
  variant_ids: field(Schema.Array(Schema.String), "Variants in `product_variants` that use it."),
};

export const ProductFields = {
  id: field(Schema.String, "Product ID. Unique inside the store."),
  currency_code: field(Optional(Schema.String), "Currency."),
  title: field(Schema.String, "Title."),
  handle: field(Optional(Schema.String), "Handle."),
  url: field(Optional(Schema.String), "Link."),
  description: field(Optional(Schema.String), "Description."),
  type: field(Optional(Schema.String), "Type."),
  vendor: field(Optional(Schema.String), "Vendor."),
  image_url: field(Optional(Schema.String), "Image link."),
  published_at_foreign: field(Schema.optional(Timestamp), "Time the shop published it."),
};

export const ProductSchema = Schema.Struct({
  key: field(Schema.String, "Store ID and product ID."),
  store_id: storeId,
  ...ProductFields,
  readAt,
})
  .annotate({ description: "Store products." })
  .pipe(Iceberg.identifier("key"));

const productId = field(Schema.String, "Product in `products`.");

export const VariantSchema = Schema.Struct({
  key: field(Schema.String, "Store ID, product ID and variant ID."),
  store_id: storeId,
  product_id: productId,
  ...VariantFields,
  readAt,
})
  .annotate({ description: "Product variants." })
  .pipe(Iceberg.identifier("key"));

export const ImageSchema = Schema.Struct({
  key: field(Schema.String, "Store ID, product ID and image ID."),
  store_id: storeId,
  product_id: productId,
  ...ImageFields,
  readAt,
})
  .annotate({ description: "Product images." })
  .pipe(Iceberg.identifier("key"));

export const CartLineFields = {
  id: field(Schema.String, "Line ID."),
  product_id: productId,
  product_title: field(Optional(Schema.String), "Product title."),
  product_variant_id: field(Schema.String, "Variant in `product_variants`."),
  product_variant_title: field(Optional(Schema.String), "Variant title."),
  quantity: field(Schema.Int, "Quantity."),
  price: field(Schema.Finite, "Price."),
};

export const OrderLineFields = {
  ...CartLineFields,
  image_url: field(Optional(Schema.String), "Image link."),
  discount: field(Optional(Schema.Finite), "Discount on the line."),
};

export const OrderFields = {
  id: field(Schema.String, "Order ID. Unique inside the store."),
  customer: customerRef,
  campaign_id: field(Optional(Schema.String), "Campaign in `campaigns` that led to the order."),
  cart_id: field(Optional(Schema.String), "Cart in `carts`."),
  landing_site: field(Optional(Schema.String), "Page the buyer landed on."),
  financial_status: field(Optional(Schema.String), "Payment status, such as `paid`."),
  fulfillment_status: field(Optional(Schema.String), "Fulfillment status, such as `shipped`."),
  currency_code: field(Schema.String, "Currency."),
  order_total: field(Schema.Finite, "Total."),
  order_url: field(Optional(Schema.String), "Link."),
  discount_total: field(Optional(Schema.Finite), "Discounts."),
  tax_total: field(Optional(Schema.Finite), "Tax."),
  shipping_total: field(Optional(Schema.Finite), "Shipping."),
  tracking_code: field(Optional(Schema.String), "Mailchimp tracking code."),
  processed_at_foreign: field(Schema.optional(Timestamp), "Time the shop processed it."),
  cancelled_at_foreign: field(Schema.optional(Timestamp), "Time the shop cancelled it."),
  updated_at_foreign: field(Schema.optional(Timestamp), "Time the shop changed it."),
  shipping_address: orderAddress,
  billing_address: orderAddress,
  promos: field(Schema.optional(Json), "Promo codes used, as JSON."),
  outreach: field(Schema.optional(Json), "Campaign or ad behind the order, as JSON."),
  tracking_number: field(Optional(Schema.String), "Shipment tracking number."),
  tracking_carrier: field(Optional(Schema.String), "Shipment carrier."),
  tracking_url: field(Optional(Schema.String), "Shipment tracking link."),
};

export const OrderSchema = Schema.Struct({
  key: field(Schema.String, "Store ID and order ID."),
  store_id: storeId,
  ...OrderFields,
  readAt,
})
  .annotate({ description: "Store orders." })
  .pipe(Iceberg.identifier("key"));

export const OrderLineSchema = Schema.Struct({
  key: field(Schema.String, "Store ID, order ID and line ID."),
  store_id: storeId,
  order_id: field(Schema.String, "Order in `orders`."),
  ...OrderLineFields,
  readAt,
})
  .annotate({ description: "Order lines." })
  .pipe(Iceberg.identifier("key"));

export const CartFields = {
  id: field(Schema.String, "Cart ID. Unique inside the store."),
  customer: customerRef,
  campaign_id: field(Optional(Schema.String), "Campaign in `campaigns` that led to the cart."),
  checkout_url: field(Optional(Schema.String), "Checkout link."),
  currency_code: field(Schema.String, "Currency."),
  order_total: field(Schema.Finite, "Total."),
  tax_total: field(Optional(Schema.Finite), "Tax."),
  created_at: field(Timestamp, "Time it was created."),
  updated_at: field(Timestamp, "Time it changed."),
};

export const CartSchema = Schema.Struct({
  key: field(Schema.String, "Store ID and cart ID."),
  store_id: storeId,
  ...CartFields,
  readAt,
})
  .annotate({ description: "Open store carts." })
  .pipe(Iceberg.identifier("key"));

export const CartLineSchema = Schema.Struct({
  key: field(Schema.String, "Store ID, cart ID and line ID."),
  store_id: storeId,
  cart_id: field(Schema.String, "Cart in `carts`."),
  ...CartLineFields,
  readAt,
})
  .annotate({ description: "Cart lines." })
  .pipe(Iceberg.identifier("key"));

export const PromoRuleFields = {
  id: field(Schema.String, "Promo rule ID. Unique inside the store."),
  title: field(Optional(Schema.String), "Title."),
  description: field(Schema.String, "Description."),
  starts_at: field(Schema.optional(Timestamp), "Time it starts."),
  ends_at: field(Schema.optional(Timestamp), "Time it ends."),
  amount: field(Schema.Finite, "Discount amount, money or a share by `type`."),
  type: field(Schema.String, "Type: `fixed` or `percentage`."),
  target: field(Schema.String, "What it discounts: `per_item`, `total` or `shipping`."),
  enabled: field(Schema.Boolean, "Whether it is on."),
  created_at_foreign: field(Schema.optional(Timestamp), "Time the shop created it."),
  updated_at_foreign: field(Schema.optional(Timestamp), "Time the shop changed it."),
};

export const PromoRuleSchema = Schema.Struct({
  key: field(Schema.String, "Store ID and promo rule ID."),
  store_id: storeId,
  ...PromoRuleFields,
  readAt,
})
  .annotate({ description: "Store promo rules." })
  .pipe(Iceberg.identifier("key"));

export const PromoCodeFields = {
  id: field(Schema.String, "Promo code ID. Unique inside the store."),
  code: field(Schema.String, "Code."),
  redemption_url: field(Schema.String, "Link that applies the code."),
  usage_count: field(Schema.Int, "Times used."),
  enabled: field(Schema.Boolean, "Whether it is on."),
  created_at_foreign: field(Schema.optional(Timestamp), "Time the shop created it."),
  updated_at_foreign: field(Schema.optional(Timestamp), "Time the shop changed it."),
};

export const PromoCodeSchema = Schema.Struct({
  key: field(Schema.String, "Store ID and promo code ID."),
  store_id: storeId,
  promo_rule_id: field(Schema.String, "Promo rule in `promo_rules`."),
  ...PromoCodeFields,
  readAt,
})
  .annotate({ description: "Store promo codes." })
  .pipe(Iceberg.identifier("key"));
