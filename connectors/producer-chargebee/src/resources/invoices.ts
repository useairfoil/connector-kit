import { Resource } from "@useairfoil/connector-kit";

import type { ChargebeeClientService } from "../client/client";

import {
  CreditNoteSchema,
  EinvoiceSchema,
  InvoiceSchema,
  OrderSchema,
  QuoteSchema,
} from "../schemas/invoices";
import { fromApi } from "../schemas/shared";
import { incremental } from "./shared";

export const makeInvoices = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "invoices",
    rowSchema: InvoiceSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(InvoiceSchema),
        path: "/invoices",
        request: { key: "invoice", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

export const makeCreditNotes = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "credit_notes",
    rowSchema: CreditNoteSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(CreditNoteSchema),
        path: "/credit_notes",
        request: { key: "credit_note", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

export const makeEinvoices = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "einvoices",
    rowSchema: EinvoiceSchema,
    version: "resource_version",
    ...incremental(
      { client, item: fromApi(EinvoiceSchema), path: "/einvoices", request: { key: "einvoice" } },
      "updated_at",
    ),
  });

export const makeQuotes = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "quotes",
    rowSchema: QuoteSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(QuoteSchema),
        path: "/quotes",
        request: { key: "quote", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });

export const makeOrders = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "orders",
    rowSchema: OrderSchema,
    version: "resource_version",
    ...incremental(
      {
        client,
        item: fromApi(OrderSchema),
        path: "/orders",
        request: { key: "order", params: { include_deleted: true } },
      },
      "updated_at",
    ),
  });
