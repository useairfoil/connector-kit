import { Demo } from "@useairfoil/connector-kit";

import {
  AddonSchema,
  AttachedItemSchema,
  BusinessEntitySchema,
  CurrencySchema,
  DifferentialPriceSchema,
  FeatureSchema,
  ItemEntitlementSchema,
  ItemFamilySchema,
  ItemPriceSchema,
  ItemSchema,
  PlanSchema,
  PriceRampSchema,
  PriceVariantSchema,
  ProductSchema,
} from "../schemas/catalog";
import { CouponCodeSchema, CouponSchema, CouponSetSchema } from "../schemas/coupons";
import {
  CommentSchema,
  CustomerSchema,
  PaymentSourceSchema,
  PromotionalCreditSchema,
} from "../schemas/customers";
import { EventSchema } from "../schemas/events";
import {
  CreditNoteSchema,
  EinvoiceSchema,
  InvoiceSchema,
  OrderSchema,
  QuoteSchema,
} from "../schemas/invoices";
import { DisputeSchema, PaymentScheduleSchema, TransactionSchema } from "../schemas/payments";
import {
  GiftSchema,
  OmnichannelSubscriptionSchema,
  SubscriptionSchema,
  UnbilledChargeSchema,
  UsageSchema,
} from "../schemas/subscriptions";

const updated = "resource_version";

export const setupTables = [
  Demo.table({ name: "business_entities", rowSchema: BusinessEntitySchema, version: "readAt" }),
  Demo.table({ name: "currencies", rowSchema: CurrencySchema, version: "readAt" }),
  Demo.table({ name: "item_families", rowSchema: ItemFamilySchema, version: updated }),
  Demo.table({ name: "items", rowSchema: ItemSchema, version: updated }),
  Demo.table({ name: "item_prices", rowSchema: ItemPriceSchema, version: updated }),
  Demo.table({ name: "attached_items", rowSchema: AttachedItemSchema, version: "readAt" }),
  Demo.table({
    name: "differential_prices",
    rowSchema: DifferentialPriceSchema,
    version: "readAt",
  }),
  Demo.table({ name: "price_variants", rowSchema: PriceVariantSchema, version: updated }),
  Demo.table({ name: "price_ramps", rowSchema: PriceRampSchema, version: updated }),
  Demo.table({ name: "products", rowSchema: ProductSchema, version: updated }),
  Demo.table({ name: "features", rowSchema: FeatureSchema, version: "readAt" }),
  Demo.table({ name: "item_entitlements", rowSchema: ItemEntitlementSchema, version: "readAt" }),
  Demo.table({ name: "plans", rowSchema: PlanSchema, version: "readAt" }),
  Demo.table({ name: "addons", rowSchema: AddonSchema, version: "readAt" }),
  Demo.table({ name: "coupons", rowSchema: CouponSchema, version: "readAt" }),
  Demo.table({ name: "coupon_sets", rowSchema: CouponSetSchema, version: "readAt" }),
  Demo.table({ name: "coupon_codes", rowSchema: CouponCodeSchema, version: "readAt" }),
] as const;

export const groupTables = [
  Demo.table({ name: "customers", rowSchema: CustomerSchema, version: updated }),
  Demo.table({ name: "payment_sources", rowSchema: PaymentSourceSchema, version: updated }),
  Demo.table({
    name: "promotional_credits",
    rowSchema: PromotionalCreditSchema,
    version: "created_at",
  }),
  Demo.table({ name: "comments", rowSchema: CommentSchema, version: "readAt" }),
  Demo.table({ name: "subscriptions", rowSchema: SubscriptionSchema, version: updated }),
  Demo.table({ name: "usages", rowSchema: UsageSchema, version: updated }),
  Demo.table({ name: "unbilled_charges", rowSchema: UnbilledChargeSchema, version: "readAt" }),
  Demo.table({ name: "gifts", rowSchema: GiftSchema, version: "readAt" }),
  Demo.table({
    name: "omnichannel_subscriptions",
    rowSchema: OmnichannelSubscriptionSchema,
    version: updated,
  }),
  Demo.table({ name: "invoices", rowSchema: InvoiceSchema, version: updated }),
  Demo.table({ name: "credit_notes", rowSchema: CreditNoteSchema, version: updated }),
  Demo.table({ name: "einvoices", rowSchema: EinvoiceSchema, version: updated }),
  Demo.table({ name: "quotes", rowSchema: QuoteSchema, version: updated }),
  Demo.table({ name: "orders", rowSchema: OrderSchema, version: updated }),
  Demo.table({ name: "transactions", rowSchema: TransactionSchema, version: updated }),
  Demo.table({ name: "disputes", rowSchema: DisputeSchema, version: "readAt" }),
  Demo.table({ name: "payment_schedules", rowSchema: PaymentScheduleSchema, version: updated }),
  Demo.table({ name: "events", rowSchema: EventSchema, version: "occurred_at" }),
] as const;

export type SetupRows = Demo.DemoRows<typeof setupTables>;
export type GroupRows = Demo.DemoRows<typeof groupTables>;
