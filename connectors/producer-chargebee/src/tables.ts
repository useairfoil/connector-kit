import type { Schema } from "effect";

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
} from "./schemas/catalog";
import { CouponCodeSchema, CouponSchema, CouponSetSchema } from "./schemas/coupons";
import {
  CommentSchema,
  CustomerSchema,
  PaymentSourceSchema,
  PromotionalCreditSchema,
} from "./schemas/customers";
import { EventSchema } from "./schemas/events";
import {
  CreditNoteSchema,
  EinvoiceSchema,
  InvoiceSchema,
  OrderSchema,
  QuoteSchema,
} from "./schemas/invoices";
import { DisputeSchema, PaymentScheduleSchema, TransactionSchema } from "./schemas/payments";
import {
  GiftSchema,
  OmnichannelSubscriptionSchema,
  SubscriptionSchema,
  UnbilledChargeSchema,
  UsageSchema,
} from "./schemas/subscriptions";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  customers: CustomerSchema,
  payment_sources: PaymentSourceSchema,
  promotional_credits: PromotionalCreditSchema,
  comments: CommentSchema,
  subscriptions: SubscriptionSchema,
  usages: UsageSchema,
  unbilled_charges: UnbilledChargeSchema,
  gifts: GiftSchema,
  omnichannel_subscriptions: OmnichannelSubscriptionSchema,
  invoices: InvoiceSchema,
  credit_notes: CreditNoteSchema,
  einvoices: EinvoiceSchema,
  quotes: QuoteSchema,
  orders: OrderSchema,
  transactions: TransactionSchema,
  disputes: DisputeSchema,
  payment_schedules: PaymentScheduleSchema,
  items: ItemSchema,
  item_prices: ItemPriceSchema,
  item_families: ItemFamilySchema,
  price_variants: PriceVariantSchema,
  price_ramps: PriceRampSchema,
  products: ProductSchema,
  attached_items: AttachedItemSchema,
  differential_prices: DifferentialPriceSchema,
  features: FeatureSchema,
  item_entitlements: ItemEntitlementSchema,
  currencies: CurrencySchema,
  business_entities: BusinessEntitySchema,
  plans: PlanSchema,
  addons: AddonSchema,
  coupons: CouponSchema,
  coupon_sets: CouponSetSchema,
  coupon_codes: CouponCodeSchema,
  events: EventSchema,
};
