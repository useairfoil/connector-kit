import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { DotNetDate, field, Optional, readAt, snapshotReadAt } from "./shared";

export const HistoryFields = {
  Changes: field(Optional(Schema.String), "What happened, such as `Approved` or `Note`."),
  Details: field(Optional(Schema.String), "Details, or the note text."),
  User: field(Optional(Schema.String), "Name of the user, or the app."),
  DateUTC: field(Optional(DotNetDate), "Time it happened."),
};

const recordFields = {
  recordType: field(Schema.String, "Endpoint of the record, such as `Invoices`."),
  recordID: field(Schema.String, "ID of the record in its table."),
};

export const HistorySchema = Schema.Struct({
  id: field(Schema.String, "Key: record type, record ID and the entry's position, oldest first."),
  ...recordFields,
  ...HistoryFields,
  readAt,
})
  .annotate({
    description:
      "Change history and notes of records. The backfill covers records changed in the last 90 days.",
  })
  .pipe(Iceberg.identifier("id"));

export const AttachmentFields = {
  AttachmentID: field(Schema.String, "Attachment ID."),
  FileName: field(Optional(Schema.String), "File name."),
  Url: field(Optional(Schema.String), "Download link. Needs a Xero token."),
  MimeType: field(Optional(Schema.String), "MIME type."),
  ContentLength: field(Optional(Schema.Finite), "Size in bytes."),
  IncludeOnline: field(Optional(Schema.Boolean), "Whether it shows on the online invoice."),
};

export const AttachmentSchema = Schema.Struct({
  ...AttachmentFields,
  ...recordFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "Attachment details of records. File contents are not read." })
  .pipe(Iceberg.identifier("AttachmentID"));
