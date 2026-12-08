import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  CartFields,
  CartLineFields,
  CartLineSchema,
  CartSchema,
  ConnectedSiteFields,
  ConnectedSiteSchema,
  CustomerFields,
  CustomerSchema,
  ImageFields,
  ImageSchema,
  OrderFields,
  OrderLineFields,
  OrderLineSchema,
  OrderSchema,
  ProductFields,
  ProductSchema,
  PromoCodeFields,
  PromoCodeSchema,
  PromoRuleFields,
  PromoRuleSchema,
  StoreFields,
  StoreSchema,
  VariantFields,
  VariantSchema,
} from "../schemas/ecommerce";
import { daily, forEachParent, type ResourceContext, snapshot } from "./shared";

export const makeStores = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "stores",
    rowSchema: StoreSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(StoreFields), "/ecommerce/stores", { items: "stores" }),
    )),
  });
});

export const makeConnectedSites = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "connected_sites",
    rowSchema: ConnectedSiteSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(ConnectedSiteFields), "/connected-sites", { items: "sites" }),
    )),
  });
});

export const makeCustomers = Effect.fnUntraced(function* ({ client, stores }: ResourceContext) {
  const read = forEachParent(stores, (storeId) =>
    client
      .list(Schema.Struct(CustomerFields), `/ecommerce/stores/${storeId}/customers`, {
        items: "customers",
      })
      .pipe(
        Effect.map((items) =>
          items.map((item) => ({ key: `${storeId}:${item.id}`, store_id: storeId, ...item })),
        ),
      ),
  );
  return Resource.entity({
    name: "customers",
    rowSchema: CustomerSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

const VariantApiSchema = Schema.Struct(VariantFields);
// A product lists at most 50 variants, so one with 50 reads them from their own endpoint.
const maxListedVariants = 50;
const ProductApiSchema = Schema.Struct({
  ...ProductFields,
  variants: Schema.Array(VariantApiSchema),
  images: Schema.Array(Schema.Struct(ImageFields)),
});

const products = ({ client, stores }: ResourceContext) =>
  forEachParent(stores, (storeId) =>
    client
      .list(ProductApiSchema, `/ecommerce/stores/${storeId}/products`, { items: "products" })
      .pipe(Effect.map((items) => items.map((product) => ({ storeId, product })))),
  );

export const makeProducts = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = products(context).pipe(
    Effect.map((items) =>
      items.map(({ storeId, product: { variants: _variants, images: _images, ...product } }) => ({
        key: `${storeId}:${product.id}`,
        store_id: storeId,
        ...product,
      })),
    ),
  );
  return Resource.entity({
    name: "products",
    rowSchema: ProductSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeProductVariants = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = forEachParent(products(context), ({ storeId, product }) =>
    (product.variants.length < maxListedVariants
      ? Effect.succeed(product.variants)
      : context.client.list(
          VariantApiSchema,
          `/ecommerce/stores/${storeId}/products/${product.id}/variants`,
          { items: "variants" },
        )
    ).pipe(
      Effect.map((variants) =>
        variants.map((variant) => ({
          key: `${storeId}:${product.id}:${variant.id}`,
          store_id: storeId,
          product_id: product.id,
          ...variant,
        })),
      ),
    ),
  );
  return Resource.entity({
    name: "product_variants",
    rowSchema: VariantSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeProductImages = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = products(context).pipe(
    Effect.map((items) =>
      items.flatMap(({ storeId, product }) =>
        product.images.map((image) => ({
          key: `${storeId}:${product.id}:${image.id}`,
          store_id: storeId,
          product_id: product.id,
          ...image,
        })),
      ),
    ),
  );
  return Resource.entity({
    name: "product_images",
    rowSchema: ImageSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

const OrderApiSchema = Schema.Struct({
  ...OrderFields,
  lines: Schema.Array(Schema.Struct(OrderLineFields)),
});

const orders = ({ client, stores }: ResourceContext) =>
  forEachParent(stores, (storeId) =>
    client
      .list(OrderApiSchema, `/ecommerce/stores/${storeId}/orders`, { items: "orders" })
      .pipe(Effect.map((items) => items.map((order) => ({ storeId, order })))),
  );

export const makeOrders = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = orders(context).pipe(
    Effect.map((items) =>
      items.map(({ storeId, order: { lines: _lines, ...order } }) => ({
        key: `${storeId}:${order.id}`,
        store_id: storeId,
        ...order,
      })),
    ),
  );
  return Resource.entity({
    name: "orders",
    rowSchema: OrderSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeOrderLines = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = orders(context).pipe(
    Effect.map((items) =>
      items.flatMap(({ storeId, order }) =>
        order.lines.map((line) => ({
          key: `${storeId}:${order.id}:${line.id}`,
          store_id: storeId,
          order_id: order.id,
          ...line,
        })),
      ),
    ),
  );
  return Resource.entity({
    name: "order_lines",
    rowSchema: OrderLineSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

const CartApiSchema = Schema.Struct({
  ...CartFields,
  lines: Schema.Array(Schema.Struct(CartLineFields)),
});

const carts = ({ client, stores }: ResourceContext) =>
  forEachParent(stores, (storeId) =>
    client
      .list(CartApiSchema, `/ecommerce/stores/${storeId}/carts`, { items: "carts" })
      .pipe(Effect.map((items) => items.map((cart) => ({ storeId, cart })))),
  );

export const makeCarts = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = carts(context).pipe(
    Effect.map((items) =>
      items.map(({ storeId, cart: { lines: _lines, ...cart } }) => ({
        key: `${storeId}:${cart.id}`,
        store_id: storeId,
        ...cart,
      })),
    ),
  );
  return Resource.entity({
    name: "carts",
    rowSchema: CartSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makeCartLines = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = carts(context).pipe(
    Effect.map((items) =>
      items.flatMap(({ storeId, cart }) =>
        cart.lines.map((line) => ({
          key: `${storeId}:${cart.id}:${line.id}`,
          store_id: storeId,
          cart_id: cart.id,
          ...line,
        })),
      ),
    ),
  );
  return Resource.entity({
    name: "cart_lines",
    rowSchema: CartLineSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

const PromoRuleApiSchema = Schema.Struct(PromoRuleFields);

const promoRules = ({ client, stores }: ResourceContext) =>
  forEachParent(stores, (storeId) =>
    client
      .list(PromoRuleApiSchema, `/ecommerce/stores/${storeId}/promo-rules`, {
        items: "promo_rules",
      })
      .pipe(Effect.map((items) => items.map((rule) => ({ storeId, rule })))),
  );

export const makePromoRules = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = promoRules(context).pipe(
    Effect.map((items) =>
      items.map(({ storeId, rule }) => ({
        key: `${storeId}:${rule.id}`,
        store_id: storeId,
        ...rule,
      })),
    ),
  );
  return Resource.entity({
    name: "promo_rules",
    rowSchema: PromoRuleSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});

export const makePromoCodes = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = forEachParent(promoRules(context), ({ storeId, rule }) =>
    context.client
      .list(
        Schema.Struct(PromoCodeFields),
        `/ecommerce/stores/${storeId}/promo-rules/${rule.id}/promo-codes`,
        { items: "promo_codes" },
      )
      .pipe(
        Effect.map((codes) =>
          codes.map((code) => ({
            key: `${storeId}:${code.id}`,
            store_id: storeId,
            promo_rule_id: rule.id,
            ...code,
          })),
        ),
      ),
  );
  return Resource.entity({
    name: "promo_codes",
    rowSchema: PromoCodeSchema,
    version: "readAt",
    ...(yield* snapshot(read, daily)),
  });
});
