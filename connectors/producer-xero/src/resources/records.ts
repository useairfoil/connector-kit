import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Schema } from "effect";

import { allPages, list, type XeroClientService } from "../client/client";
import {
  AttachmentFields,
  AttachmentSchema,
  HistoryFields,
  HistorySchema,
} from "../schemas/records";
import { Optional } from "../schemas/shared";
import { hourly, snapshot } from "./shared";

type RecordType = {
  /** Endpoint, such as `Invoices`. */
  readonly name: string;
  /** Field with the record's ID, such as `InvoiceID`. */
  readonly idKey: string;
  readonly paged: boolean;
  readonly history: boolean;
  readonly attachments: boolean;
};

const recordTypes: ReadonlyArray<RecordType> = [
  { name: "Invoices", idKey: "InvoiceID", paged: true, history: true, attachments: true },
  { name: "CreditNotes", idKey: "CreditNoteID", paged: true, history: true, attachments: true },
  { name: "Contacts", idKey: "ContactID", paged: true, history: true, attachments: true },
  { name: "Payments", idKey: "PaymentID", paged: true, history: true, attachments: false },
  { name: "Overpayments", idKey: "OverpaymentID", paged: true, history: true, attachments: false },
  { name: "Prepayments", idKey: "PrepaymentID", paged: true, history: true, attachments: false },
  {
    name: "BatchPayments",
    idKey: "BatchPaymentID",
    paged: false,
    history: true,
    attachments: false,
  },
  {
    name: "BankTransactions",
    idKey: "BankTransactionID",
    paged: true,
    history: true,
    attachments: true,
  },
  {
    name: "BankTransfers",
    idKey: "BankTransferID",
    paged: false,
    history: true,
    attachments: true,
  },
  {
    name: "ManualJournals",
    idKey: "ManualJournalID",
    paged: true,
    history: true,
    attachments: true,
  },
  {
    name: "PurchaseOrders",
    idKey: "PurchaseOrderID",
    paged: true,
    history: true,
    attachments: true,
  },
  { name: "Quotes", idKey: "QuoteID", paged: true, history: true, attachments: true },
  {
    name: "RepeatingInvoices",
    idKey: "RepeatingInvoiceID",
    paged: false,
    history: true,
    attachments: true,
  },
  { name: "Items", idKey: "ItemID", paged: false, history: true, attachments: false },
  { name: "Accounts", idKey: "AccountID", paged: false, history: false, attachments: true },
];

const pageSize = 1000;
const backfillWindow = Duration.days(90);
const overlap = Duration.minutes(1);

const HistoryApiSchema = Schema.Struct(HistoryFields);
const AttachmentApiSchema = Schema.Struct(AttachmentFields);

/** The IDs of a type's records, changed since `modifiedSince` when given. */
const records = (client: XeroClientService, type: RecordType, modifiedSince?: Date) => {
  const item = Schema.Struct({
    id: Schema.String,
    hasAttachments: Optional(Schema.Boolean),
  }).pipe(Schema.encodeKeys({ id: type.idKey, hasAttachments: "HasAttachments" }));
  const path = `/api.xro/2.0/${type.name}`;
  return type.paged
    ? allPages(pageSize, (page) =>
        list(client, type.name, item, path, { params: { page, pageSize }, modifiedSince }),
      )
    : list(client, type.name, item, path, { modifiedSince });
};

const historyOf = (client: XeroClientService, type: RecordType, recordID: string, readAt: Date) =>
  list(
    client,
    "HistoryRecords",
    HistoryApiSchema,
    `/api.xro/2.0/${type.name}/${recordID}/History`,
  ).pipe(
    // Newest first, so the position counts from the end to stay stable.
    Effect.map((entries) =>
      entries.map((entry, index) => ({
        ...entry,
        id: `${type.name}|${recordID}|${entries.length - 1 - index}`,
        recordType: type.name,
        recordID,
        readAt,
      })),
    ),
  );

const historyTypes = recordTypes.filter((type) => type.history);

const changedHistory = (client: XeroClientService, type: RecordType, since: Date) =>
  Effect.gen(function* () {
    const readAt = yield* DateTime.nowAsDate;
    const changed = yield* records(client, type, since);
    const rows = yield* Effect.forEach(changed, ({ id }) => historyOf(client, type, id, readAt));
    return rows.flat();
  });

/** History costs a call per record, so only changed records are read. */
export const makeHistory = (client: XeroClientService) =>
  Resource.entity({
    name: "history",
    rowSchema: HistorySchema,
    version: "readAt",
    check: DateTime.nowAsDate.pipe(
      Effect.flatMap((now) => records(client, recordTypes[0], now)),
      Effect.asVoid,
    ),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) => {
        const index = typeof pageCursor === "number" ? pageCursor : 0;
        const since = new Date(
          new Date(String(cutoff)).getTime() - Duration.toMillis(backfillWindow),
        );
        return changedHistory(client, historyTypes[index], since).pipe(
          Effect.map((rows) => ({
            rows,
            nextPageCursor: index + 1,
            hasMore: index + 1 < historyTypes.length,
          })),
        );
      },
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const next = yield* Cursor.nowIsoDateTime;
          const since = new Date(new Date(String(cursor)).getTime() - Duration.toMillis(overlap));
          const rows = yield* Effect.forEach(historyTypes, (type) =>
            changedHistory(client, type, since),
          );
          return { rows: rows.flat(), cursor: next };
        }),
    }),
  });

/** Attachments cost a call per record, so only records with attachments are read. */
export const makeAttachments = Effect.fnUntraced(function* (client: XeroClientService) {
  const read = Effect.forEach(
    recordTypes.filter((type) => type.attachments),
    (type) =>
      records(client, type).pipe(
        Effect.flatMap((all) =>
          Effect.forEach(
            all.filter((record) => record.hasAttachments === true),
            ({ id }) =>
              list(
                client,
                "Attachments",
                AttachmentApiSchema,
                `/api.xro/2.0/${type.name}/${id}/Attachments`,
              ).pipe(
                Effect.map((attachments) =>
                  attachments.map((attachment) => ({
                    ...attachment,
                    recordType: type.name,
                    recordID: id,
                  })),
                ),
              ),
          ),
        ),
        Effect.map((rows) => rows.flat()),
      ),
  ).pipe(Effect.map((rows) => rows.flat()));
  return Resource.entity({
    name: "attachments",
    rowSchema: AttachmentSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});
