import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { NoteApi } from "./contacts";
import { deleted, field, Optional, RefIds, StringMap, Time } from "./shared";

const CompanyFields = {
  id: field(Schema.String, "Company ID."),
  company_id: field(Optional(Schema.String), "ID from the customer's own system."),
  name: field(Optional(Schema.String), "Name."),
  app_id: field(Optional(Schema.String), "Workspace ID."),
  plan: field(
    Optional(Schema.Struct({ id: Optional(Schema.String), name: Optional(Schema.String) })),
    "Plan the company is on.",
  ),
  size: field(Optional(Schema.Int), "Number of employees."),
  website: field(Optional(Schema.String), "Website."),
  industry: field(Optional(Schema.String), "Industry."),
  monthly_spend: field(Optional(Schema.Finite), "Monthly spend."),
  session_count: field(Optional(Schema.Int), "Sessions of its contacts."),
  user_count: field(Optional(Schema.Int), "Users in the company."),
  remote_created_at: field(Optional(Time), "Created in the customer's own system."),
  created_at: field(Time, "Created in Intercom."),
  updated_at: field(Time, "Last changed."),
  last_request_at: field(Optional(Time), "Last seen in the product."),
  custom_attributes: field(
    Optional(StringMap),
    "Custom attributes by name. Values that aren't text are JSON. Types are in `data_attributes`.",
  ),
  tag_ids: field(Optional(RefIds("tags")), "Tags in `tags`."),
  segment_ids: field(Optional(RefIds("segments")), "Segments in `segments`."),
};

export const CompanyApi = Schema.Struct(CompanyFields).pipe(
  Schema.encodeKeys({ tag_ids: "tags", segment_ids: "segments" }),
);

export const CompanySchema = Schema.Struct({
  ...CompanyFields,
  _af_deleted: deleted,
})
  .annotate({ description: "Companies. Intercom hides companies with no contacts." })
  .pipe(Iceberg.identifier("id"));

export const CompanyNoteSchema = Schema.Struct({
  id: NoteApi.fields.id,
  company_id: field(Schema.String, "Company in `companies`."),
  author_id: field(Optional(Schema.String), "Admin in `admins` who wrote it."),
  body: NoteApi.fields.body,
  created_at: NoteApi.fields.created_at,
  readAt: field(
    Schema.Date,
    "Time the connector read the company's notes. A note with an older `readAt` than the newest for its company was deleted.",
  ),
})
  .annotate({ description: "Notes teammates wrote on companies." })
  .pipe(Iceberg.identifier("id"));
