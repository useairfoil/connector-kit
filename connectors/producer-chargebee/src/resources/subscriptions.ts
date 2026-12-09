import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { ChargebeeClientService } from "../client/client";

import { fromApi } from "../schemas/shared";
import {
  GiftFields,
  GiftSchema,
  OmnichannelSubscriptionSchema,
  SubscriptionSchema,
  UnbilledChargeFields,
  UnbilledChargeSchema,
  UsageSchema,
} from "../schemas/subscriptions";
import { incremental, listSnapshot } from "./shared";

export const makeSubscriptions = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "subscriptions",
    rowSchema: SubscriptionSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(SubscriptionSchema),
        path: "/subscriptions",
        request: { key: "subscription", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

// A deleted usage is gone from the list, so it isn't seen.
export const makeUsages = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "usages",
    rowSchema: UsageSchema,
    version: "resource_version",
    ...incremental(
      { client, item: UsageSchema, path: "/usages", request: { key: "usage" } },
      "updated_at",
    ),
  });

export const makeUnbilledCharges = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "unbilled_charges",
    rowSchema: UnbilledChargeSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(UnbilledChargeFields),
      path: "/unbilled_charges",
      request: { key: "unbilled_charge" },
    })),
  });
});

export const makeGifts = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "gifts",
    rowSchema: GiftSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(GiftFields),
      path: "/gifts",
      request: { key: "gift" },
    })),
  });
});

export const makeOmnichannelSubscriptions = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "omnichannel_subscriptions",
    rowSchema: OmnichannelSubscriptionSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: OmnichannelSubscriptionSchema,
        path: "/omnichannel_subscriptions",
        request: { key: "omnichannel_subscription" },
      },
      "updated_at",
    ),
  });
