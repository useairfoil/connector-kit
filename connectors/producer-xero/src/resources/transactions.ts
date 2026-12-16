import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import { allPages, list, type XeroClientService } from "../client/client";
import {
  BankTransactionFields,
  BankTransactionSchema,
  BankTransferFields,
  BankTransferSchema,
  BatchPaymentFields,
  BatchPaymentSchema,
  LinkedTransactionFields,
  LinkedTransactionSchema,
  ManualJournalFields,
  ManualJournalSchema,
  PurchaseOrderFields,
  PurchaseOrderSchema,
  QuoteFields,
  QuoteSchema,
  RepeatingInvoiceFields,
  RepeatingInvoiceSchema,
} from "../schemas/transactions";
import { markDeleted, modified, snapshot, withStatus } from "./shared";

const pageSize = 1000;

export const makeBankTransactions = (client: XeroClientService) => {
  const item = Schema.Struct(BankTransactionFields);
  return Resource.entity({
    name: "bank_transactions",
    rowSchema: BankTransactionSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "BankTransactions", item, "/api.xro/2.0/BankTransactions", {
            params: { page, pageSize, unitdp: 4 },
            modifiedSince,
          }),
      },
      withStatus,
    ),
  });
};

export const makeBankTransfers = (client: XeroClientService) => {
  const item = Schema.Struct(BankTransferFields);
  return Resource.entity({
    name: "bank_transfers",
    rowSchema: BankTransferSchema,
    version: "readAt",
    ...modified(
      {
        read: ({ modifiedSince }) =>
          list(client, "BankTransfers", item, "/api.xro/2.0/BankTransfers", {
            params: { includeDeleted: true },
            modifiedSince,
          }),
      },
      withStatus,
    ),
  });
};

export const makeBatchPayments = (client: XeroClientService) => {
  const item = Schema.Struct(BatchPaymentFields);
  return Resource.entity({
    name: "batch_payments",
    rowSchema: BatchPaymentSchema,
    version: "readAt",
    ...modified(
      {
        read: ({ modifiedSince }) =>
          list(client, "BatchPayments", item, "/api.xro/2.0/BatchPayments", { modifiedSince }),
      },
      withStatus,
    ),
  });
};

export const makeManualJournals = (client: XeroClientService) => {
  const item = Schema.Struct(ManualJournalFields);
  return Resource.entity({
    name: "manual_journals",
    rowSchema: ManualJournalSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "ManualJournals", item, "/api.xro/2.0/ManualJournals", {
            params: { page, pageSize },
            modifiedSince,
          }),
      },
      withStatus,
    ),
  });
};

export const makePurchaseOrders = (client: XeroClientService) => {
  const item = Schema.Struct(PurchaseOrderFields);
  return Resource.entity({
    name: "purchase_orders",
    rowSchema: PurchaseOrderSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "PurchaseOrders", item, "/api.xro/2.0/PurchaseOrders", {
            params: { page, pageSize },
            modifiedSince,
          }),
      },
      withStatus,
    ),
  });
};

export const makeQuotes = (client: XeroClientService) => {
  const item = Schema.Struct(QuoteFields);
  return Resource.entity({
    name: "quotes",
    rowSchema: QuoteSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "Quotes", item, "/api.xro/2.0/Quotes", {
            params: { page, pageSize },
            modifiedSince,
          }),
      },
      withStatus,
    ),
  });
};

export const makeRepeatingInvoices = Effect.fnUntraced(function* (client: XeroClientService) {
  const item = Schema.Struct(RepeatingInvoiceFields);
  return Resource.entity({
    name: "repeating_invoices",
    rowSchema: RepeatingInvoiceSchema,
    version: "readAt",
    ...(yield* snapshot(
      list(client, "RepeatingInvoices", item, "/api.xro/2.0/RepeatingInvoices").pipe(
        Effect.map((invoices) => invoices.map(markDeleted)),
      ),
    )),
  });
});

// Xero returns 100 linked transactions a page, with no page size.
const linkedPageSize = 100;

export const makeLinkedTransactions = Effect.fnUntraced(function* (client: XeroClientService) {
  const item = Schema.Struct(LinkedTransactionFields);
  return Resource.entity({
    name: "linked_transactions",
    rowSchema: LinkedTransactionSchema,
    version: "readAt",
    ...(yield* snapshot(
      allPages(linkedPageSize, (page) =>
        list(client, "LinkedTransactions", item, "/api.xro/2.0/LinkedTransactions", {
          params: { page },
        }),
      ),
    )),
  });
});
