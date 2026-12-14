import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, maybe, readAt, UnixSeconds } from "./shared";

// From the Lookup Table API 2 docs. Their list example leaves out the fields
// read with `maybe`.
export const LookupTableFields = {
  name: field(Schema.String, "Table name."),
  fileName: maybe(Schema.String, "Name of the uploaded CSV."),
  columnHeaders: field(Schema.Array(Schema.String), "CSV column names."),
  keyColumnHeader: maybe(Schema.String, "Column matched to the property."),
  keyProperty: maybe(
    Schema.Struct({
      type: field(Schema.String, "Property kind, such as `event` or `user`."),
      value: field(Schema.String, "Property name."),
      groupType: maybe(Schema.String, "Group type, for group properties."),
    }),
    "Property the table looks values up by.",
  ),
  rowCount: maybe(Long, "Rows."),
  sizeBytes: maybe(Long, "Size of the CSV, in bytes."),
  isConfigured: maybe(Schema.Boolean, "Whether it is set up for use."),
  createdAt: maybe(UnixSeconds, "When it was made."),
  createdBy: maybe(Schema.String, "Who made it."),
  lastModifiedAt: maybe(UnixSeconds, "When it last changed."),
  lastModifiedBy: maybe(Schema.String, "Who last changed it."),
  isDeleted: maybe(Schema.Boolean, "Deleted."),
};

export const LookupTableSchema = Schema.Struct({ ...LookupTableFields, readAt })
  .annotate({
    description:
      "Lookup tables, without their rows. A table whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("name"));

export type LookupTable = Schema.Schema.Type<typeof LookupTableSchema>;
