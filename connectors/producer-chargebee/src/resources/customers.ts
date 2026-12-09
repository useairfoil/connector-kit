import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { ChargebeeClientService } from "../client/client";

import {
  CommentFields,
  CommentSchema,
  CustomerSchema,
  PaymentSourceSchema,
  PromotionalCreditSchema,
} from "../schemas/customers";
import { fromApi } from "../schemas/shared";
import { daily, incremental, listSnapshot } from "./shared";

export const makeCustomers = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "customers",
    rowSchema: CustomerSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(CustomerSchema),
        path: "/customers",
        request: { key: "customer", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

export const makePaymentSources = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "payment_sources",
    rowSchema: PaymentSourceSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(PaymentSourceSchema),
        path: "/payment_sources",
        request: { key: "payment_source", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

export const makePromotionalCredits = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "promotional_credits",
    rowSchema: PromotionalCreditSchema,
    version: "created_at",
    ...incremental(
      {
        client,
        item: PromotionalCreditSchema,
        path: "/promotional_credits",
        request: { key: "promotional_credit" },
      },
      "created_at",
    ),
  });

export const makeComments = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "comments",
    rowSchema: CommentSchema,
    version: "readAt",
    ...(yield* listSnapshot(
      {
        client,
        item: Schema.Struct(CommentFields),
        path: "/comments",
        request: { key: "comment" },
      },
      daily,
    )),
  });
});
