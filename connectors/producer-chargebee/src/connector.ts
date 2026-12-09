import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { ChargebeeConfig } from "./manifest";

import * as ChargebeeClient from "./client/client";
import { manifest } from "./manifest";
import {
  makeAddons,
  makeAttachedItems,
  makeBusinessEntities,
  makeCurrencies,
  makeDifferentialPrices,
  makeFeatures,
  makeItemEntitlements,
  makeItemFamilies,
  makeItemPrices,
  makeItems,
  makePlans,
  makePriceRamps,
  makePriceVariants,
  makeProducts,
} from "./resources/catalog";
import { makeCouponCodes, makeCoupons, makeCouponSets } from "./resources/coupons";
import {
  makeComments,
  makeCustomers,
  makePaymentSources,
  makePromotionalCredits,
} from "./resources/customers";
import { makeEvents } from "./resources/events";
import {
  makeCreditNotes,
  makeEinvoices,
  makeInvoices,
  makeOrders,
  makeQuotes,
} from "./resources/invoices";
import { makeDisputes, makePaymentSchedules, makeTransactions } from "./resources/payments";
import {
  makeGifts,
  makeOmnichannelSubscriptions,
  makeSubscriptions,
  makeUnbilledCharges,
  makeUsages,
} from "./resources/subscriptions";
export { ChargebeeConfigDef, manifest } from "./manifest";
export type { ChargebeeConfig } from "./manifest";

export const make = Effect.fnUntraced(function* () {
  const client = yield* ChargebeeClient.ChargebeeClient;

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      makeCustomers(client),
      makePaymentSources(client),
      makePromotionalCredits(client),
      yield* makeComments(client),
      makeSubscriptions(client),
      makeUsages(client),
      yield* makeUnbilledCharges(client),
      yield* makeGifts(client),
      makeOmnichannelSubscriptions(client),
      makeInvoices(client),
      makeCreditNotes(client),
      makeEinvoices(client),
      makeQuotes(client),
      makeOrders(client),
      makeTransactions(client),
      yield* makeDisputes(client),
      makePaymentSchedules(client),
      makeItems(client),
      makeItemPrices(client),
      makeItemFamilies(client),
      makePriceVariants(client),
      makePriceRamps(client),
      makeProducts(client),
      yield* makeAttachedItems(client),
      yield* makeDifferentialPrices(client),
      yield* makeFeatures(client),
      yield* makeItemEntitlements(client),
      yield* makeCurrencies(client),
      yield* makeBusinessEntities(client),
      yield* makePlans(client),
      yield* makeAddons(client),
      yield* makeCoupons(client),
      yield* makeCouponSets(client),
      yield* makeCouponCodes(client),
      makeEvents(client),
    ],
  });
});

export type ChargebeeConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class ChargebeeConnector extends Context.Service<
  ChargebeeConnector,
  ChargebeeConnectorRuntime
>()("@useairfoil/producer-chargebee/ChargebeeConnector") {}

export const layer = (config: ChargebeeConfig) =>
  Layer.effect(ChargebeeConnector)(
    make().pipe(Effect.annotateLogs({ component: "chargebee" })),
  ).pipe(Layer.provide(ChargebeeClient.layer(config)));

export const layerConfig = (config: Config.Wrap<ChargebeeConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
