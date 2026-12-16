import { type ConnectorError, Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import { list, type XeroClientService } from "../client/client";
import {
  CreditNoteFields,
  CreditNoteSchema,
  OverpaymentFields,
  OverpaymentSchema,
  PaymentFields,
  PaymentSchema,
  PrepaymentFields,
  PrepaymentSchema,
} from "../schemas/payments";
import { modified, reread, withReadAt, withStatus } from "./shared";

const pageSize = 1000;

// These lists have no `IDs` filter, so a webhook reads each record alone.
const oneByOne =
  <A>(read: (id: string) => Effect.Effect<ReadonlyArray<A>, ConnectorError>) =>
  (ids: ReadonlyArray<string>) =>
    Effect.forEach(ids, read, { concurrency: 5 }).pipe(Effect.map((lists) => lists.flat()));

export const makeCreditNotes = (client: XeroClientService) => {
  const path = "/api.xro/2.0/CreditNotes";
  const item = Schema.Struct(CreditNoteFields);
  return Resource.entity({
    name: "credit_notes",
    rowSchema: CreditNoteSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "CreditNotes", item, path, {
            params: { page, pageSize, unitdp: 4 },
            modifiedSince,
          }),
      },
      withStatus,
    ),
    webhook: reread(
      oneByOne((id) =>
        list(client, "CreditNotes", item, `${path}/${id}`, { params: { unitdp: 4 } }),
      ),
      withStatus,
    ),
  });
};

export const makePayments = (client: XeroClientService) => {
  const path = "/api.xro/2.0/Payments";
  const item = Schema.Struct(PaymentFields);
  return Resource.entity({
    name: "payments",
    rowSchema: PaymentSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "Payments", item, path, { params: { page, pageSize }, modifiedSince }),
      },
      withStatus,
    ),
    webhook: reread(
      oneByOne((id) => list(client, "Payments", item, `${path}/${id}`)),
      withStatus,
    ),
  });
};

export const makeOverpayments = (client: XeroClientService) => {
  const path = "/api.xro/2.0/Overpayments";
  const item = Schema.Struct(OverpaymentFields);
  return Resource.entity({
    name: "overpayments",
    rowSchema: OverpaymentSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "Overpayments", item, path, {
            params: { page, pageSize, unitdp: 4 },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
    webhook: reread(
      oneByOne((id) => list(client, "Overpayments", item, `${path}/${id}`)),
      withReadAt,
    ),
  });
};

export const makePrepayments = (client: XeroClientService) => {
  const path = "/api.xro/2.0/Prepayments";
  const item = Schema.Struct(PrepaymentFields);
  return Resource.entity({
    name: "prepayments",
    rowSchema: PrepaymentSchema,
    version: "readAt",
    ...modified(
      {
        pageSize,
        read: ({ page = 1, modifiedSince }) =>
          list(client, "Prepayments", item, path, {
            params: { page, pageSize, unitdp: 4 },
            modifiedSince,
          }),
      },
      withReadAt,
    ),
    webhook: reread(
      oneByOne((id) => list(client, "Prepayments", item, `${path}/${id}`)),
      withReadAt,
    ),
  });
};
