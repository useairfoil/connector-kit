import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { ChargebeeClientService } from "../client/client";

import {
  CouponCodeFields,
  CouponCodeSchema,
  CouponFields,
  CouponSchema,
  CouponSetFields,
  CouponSetSchema,
} from "../schemas/coupons";
import { daily, listSnapshot } from "./shared";

// Read in full: a coupon with nothing linked is removed when deleted, and its
// `redemptions` can change without a new `updated_at`.
export const makeCoupons = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "coupons",
    rowSchema: CouponSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(CouponFields),
      path: "/coupons",
      request: { key: "coupon" },
    })),
  });
});

export const makeCouponSets = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "coupon_sets",
    rowSchema: CouponSetSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(CouponSetFields),
      path: "/coupon_sets",
      request: { key: "coupon_set" },
    })),
  });
});

export const makeCouponCodes = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "coupon_codes",
    rowSchema: CouponCodeSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      {
        client,
        item: Schema.Struct(CouponCodeFields),
        path: "/coupon_codes",
        request: { key: "coupon_code" },
      },
      daily,
    )),
  });
});
