import type { ConnectorError } from "@useairfoil/connector-kit";

import { Resource } from "@useairfoil/connector-kit";
import { Array, Effect, Schema } from "effect";

import { list, type Params, type XeroClientService } from "../client/client";
import { ContactFields, ContactSchema } from "../schemas/contacts";
import { InvoiceFields, InvoiceSchema } from "../schemas/invoices";
import { modified, reread, withReadAt, withStatus } from "./shared";

const InvoiceApiSchema = Schema.Struct(InvoiceFields);
const ContactApiSchema = Schema.Struct(ContactFields);

const pageSize = 1000;
// Xero suggests about 40 IDs a call.
const idsPerCall = 40;

const inChunks =
  <A>(read: (ids: string) => Effect.Effect<ReadonlyArray<A>, ConnectorError>) =>
  (ids: ReadonlyArray<string>) =>
    Effect.forEach(Array.chunksOf(ids, idsPerCall), (chunk) => read(chunk.join(","))).pipe(
      Effect.map(Array.flatten),
    );

export const makeInvoices = (client: XeroClientService) => {
  const path = "/api.xro/2.0/Invoices";
  // Only a paged read returns line items.
  const read = (params: Params, modifiedSince?: Date) =>
    list(client, "Invoices", InvoiceApiSchema, path, {
      params: { includeArchived: true, unitdp: 4, ...params },
      modifiedSince,
    });

  return Resource.entity({
    name: "invoices",
    rowSchema: InvoiceSchema,
    version: "readAt",
    ...modified(
      { pageSize, read: ({ page = 1, modifiedSince }) => read({ page, pageSize }, modifiedSince) },
      withStatus,
    ),
    webhook: reread(
      inChunks((IDs) => read({ IDs, page: 1 })),
      withStatus,
    ),
  });
};

// A contact under a GDPR erasure request is sent as a delete, so its personal
// data leaves the table.
const contactRow = (contact: typeof ContactApiSchema.Type, readAt: Date) =>
  contact.ContactStatus === "GDPRREQUEST"
    ? { ContactID: contact.ContactID, readAt, _af_deleted: true as const }
    : withReadAt(contact, readAt);

export const makeContacts = (client: XeroClientService) => {
  const path = "/api.xro/2.0/Contacts";
  const read = (params: Params, modifiedSince?: Date) =>
    list(client, "Contacts", ContactApiSchema, path, {
      params: { includeArchived: true, ...params },
      modifiedSince,
    });

  return Resource.entity({
    name: "contacts",
    rowSchema: ContactSchema,
    version: "readAt",
    ...modified(
      { pageSize, read: ({ page = 1, modifiedSince }) => read({ page, pageSize }, modifiedSince) },
      contactRow,
    ),
    webhook: reread(
      inChunks((IDs) => read({ IDs, page: 1 })),
      contactRow,
    ),
  });
};
