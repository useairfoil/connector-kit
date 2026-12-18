import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  BillSchema,
  CardTransactionSchema,
  FinanceCategoryFields,
  FinanceCategorySchema,
  FinanceVendorFields,
  FinanceVendorSchema,
  ReimbursementSchema,
} from "../schemas/spend";
import { type ResourceContext, snapshot, sorted } from "./shared";

export const makeBills = (context: ResourceContext) =>
  Resource.entity({
    name: "bills",
    rowSchema: BillSchema,
    version: "updated_at",
    ...sorted(context, BillSchema, "/bills/"),
  });

export const makeCardTransactions = (context: ResourceContext) =>
  Resource.entity({
    name: "card_transactions",
    rowSchema: CardTransactionSchema,
    version: "updated_at",
    ...sorted(context, CardTransactionSchema, "/card-transactions/"),
  });

export const makeReimbursements = (context: ResourceContext) =>
  Resource.entity({
    name: "reimbursements",
    rowSchema: ReimbursementSchema,
    version: "updated_at",
    ...sorted(context, ReimbursementSchema, "/reimbursements/"),
  });

export const makeFinanceCategories = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "finance_categories",
    rowSchema: FinanceCategorySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(FinanceCategoryFields), "/finance-categories/"))),
  });
});

export const makeFinanceVendors = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "finance_vendors",
    rowSchema: FinanceVendorSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(FinanceVendorFields), "/finance-vendors/"))),
  });
});
