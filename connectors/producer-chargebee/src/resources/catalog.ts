import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { ChargebeeClientService } from "../client/client";

import {
  AddonFields,
  AddonSchema,
  AttachedItemFields,
  AttachedItemSchema,
  BusinessEntityFields,
  BusinessEntitySchema,
  CurrencyFields,
  CurrencySchema,
  DifferentialPriceFields,
  DifferentialPriceSchema,
  FeatureFields,
  FeatureSchema,
  ItemEntitlementFields,
  ItemEntitlementSchema,
  ItemFamilySchema,
  ItemPriceSchema,
  ItemSchema,
  PlanFields,
  PlanSchema,
  PriceRampSchema,
  PriceVariantSchema,
  ProductSchema,
} from "../schemas/catalog";
import { fromApi } from "../schemas/shared";
import { IdSchema, incremental, listSnapshot, perParentSnapshot } from "./shared";

export const makeItems = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "items",
    rowSchema: ItemSchema,
    version: "resource_version",
    ...incremental(
      { client, item: fromApi(ItemSchema), path: "/items", request: { key: "item" } },
      "updated_at",
    ),
  });

export const makeItemPrices = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "item_prices",
    rowSchema: ItemPriceSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(ItemPriceSchema),
        path: "/item_prices",
        request: { key: "item_price" },
      },
      "updated_at",
    ),
  });

export const makeItemFamilies = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "item_families",
    rowSchema: ItemFamilySchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(ItemFamilySchema),
        path: "/item_families",
        request: { key: "item_family" },
      },
      "updated_at",
    ),
  });

export const makePriceVariants = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "price_variants",
    rowSchema: PriceVariantSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(PriceVariantSchema),
        path: "/price_variants",
        request: { key: "price_variant" },
      },
      "updated_at",
    ),
  });

export const makePriceRamps = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "price_ramps",
    rowSchema: PriceRampSchema,
    version: "resource_version",
    ...incremental(
      { client, item: PriceRampSchema, path: "/price_ramps", request: { key: "price_ramp" } },
      "updated_at",
    ),
  });

export const makeProducts = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "products",
    rowSchema: ProductSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(ProductSchema),
        path: "/products",
        request: { key: "product", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

// Only plan items have attached items.
const planItems = (client: ChargebeeClientService) =>
  client
    .list(IdSchema, "/items", { key: "item", params: { "type[is]": "plan" } })
    .pipe(Effect.map((items) => items.map((item) => item.id)));

export const makeAttachedItems = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  const item = Schema.Struct(AttachedItemFields);
  return Resource.entity({
    name: "attached_items",
    rowSchema: AttachedItemSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(planItems(client), (itemId) =>
      client.list(item, `/items/${itemId}/attached_items`, { key: "attached_item" }),
    )),
  });
});

export const makeDifferentialPrices = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "differential_prices",
    rowSchema: DifferentialPriceSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(DifferentialPriceFields),
      path: "/differential_prices",
      request: { key: "differential_price" },
    })),
  });
});

export const makeFeatures = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "features",
    rowSchema: FeatureSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(FeatureFields),
      path: "/features",
      request: { key: "feature" },
    })),
  });
});

export const makeItemEntitlements = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  const item = Schema.Struct(ItemEntitlementFields);
  const features = client
    .list(IdSchema, "/features", { key: "feature" })
    .pipe(Effect.map((features) => features.map((feature) => feature.id)));
  return Resource.entity({
    name: "item_entitlements",
    rowSchema: ItemEntitlementSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(features, (featureId) =>
      client.list(item, `/features/${featureId}/item_entitlements`, { key: "item_entitlement" }),
    )),
  });
});

export const makeCurrencies = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "currencies",
    rowSchema: CurrencySchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(CurrencyFields),
      path: "/currencies/list",
      request: { key: "currency" },
    })),
  });
});

export const makeBusinessEntities = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "business_entities",
    rowSchema: BusinessEntitySchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(BusinessEntityFields),
      path: "/business_entities",
      request: { key: "business_entity" },
    })),
  });
});

export const makePlans = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "plans",
    rowSchema: PlanSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(PlanFields),
      path: "/plans",
      request: { key: "plan" },
    })),
  });
});

export const makeAddons = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "addons",
    rowSchema: AddonSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(AddonFields),
      path: "/addons",
      request: { key: "addon" },
    })),
  });
});
