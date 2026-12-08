import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { createdAt, field, id, readAt, Values } from "./shared";

export const RecordFields = {
  created_at: createdAt("record"),
  web_url: field(Schema.String, "Link to the record in Attio."),
  values: Values,
};

const recordSchema = (object: string, description: string) =>
  Schema.Struct({
    id: id(`Attio record ID of the ${object}.`),
    object_id: id("Attio object ID."),
    ...RecordFields,
    readAt,
  })
    .annotate({ description })
    .pipe(Iceberg.identifier("id"));

export const PersonSchema = recordSchema("person", "Attio people.");
export const CompanySchema = recordSchema("company", "Attio companies.");
export const DealSchema = recordSchema("deal", "Attio deals. Only if deals are on.");
export const UserSchema = recordSchema("user", "Attio users of your product. Only if on.");
export const WorkspaceSchema = recordSchema(
  "workspace",
  "Attio workspaces, the accounts of your product. Only if on.",
);

export const CustomObjectRecordSchema = Schema.Struct({
  id: id("Attio record ID."),
  object_id: id("Attio object ID."),
  object: field(Schema.NullOr(Schema.String), "Slug of the custom object."),
  ...RecordFields,
  readAt,
})
  .annotate({ description: "Records of every custom object." })
  .pipe(Iceberg.identifier("id"));

export const ListEntryFields = {
  parent_record_id: id("Record the entry is for."),
  parent_object: field(Schema.String, "Slug or ID of the record's object."),
  created_at: createdAt("entry"),
  entry_values: Values,
};

export const ListEntrySchema = Schema.Struct({
  id: id("Attio list entry ID."),
  list_id: id("Attio list ID."),
  ...ListEntryFields,
  readAt,
})
  .annotate({ description: "Entries of every list, with the list's own attributes." })
  .pipe(Iceberg.identifier("id"));

export const ActivityRecordFields = {
  created_at: createdAt("activity record"),
  values: Values,
};

export const ActivityRecordSchema = Schema.Struct({
  id: id("Attio activity record ID."),
  activity_id: id("Attio activity ID."),
  ...ActivityRecordFields,
  readAt,
})
  .annotate({ description: "Records of every activity, such as one phone call." })
  .pipe(Iceberg.identifier("id"));
