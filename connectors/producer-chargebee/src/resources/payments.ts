import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { ChargebeeClientService } from "../client/client";

import {
  DisputeFields,
  DisputeSchema,
  PaymentScheduleSchema,
  TransactionSchema,
} from "../schemas/payments";
import { fromApi } from "../schemas/shared";
import { incremental, listSnapshot } from "./shared";

export const makeTransactions = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "transactions",
    rowSchema: TransactionSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(TransactionSchema),
        path: "/transactions",
        request: { key: "transaction", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

export const makeDisputes = Effect.fnUntraced(function* (client: ChargebeeClientService) {
  return Resource.entity({
    name: "disputes",
    rowSchema: DisputeSchema,
    version: "readAt",
    ...(yield* listSnapshot({
      client,
      item: Schema.Struct(DisputeFields),
      path: "/disputes",
      request: { key: "dispute" },
    })),
  });
});

export const makePaymentSchedules = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "payment_schedules",
    rowSchema: PaymentScheduleSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: PaymentScheduleSchema,
        path: "/payment_schedules",
        request: { key: "payment_schedule" },
      },
      "updated_at",
    ),
  });
