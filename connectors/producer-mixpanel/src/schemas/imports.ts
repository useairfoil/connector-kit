import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, readAt } from "./shared";

export const LookupTableFields = {
  id: field(Schema.String, "Lookup table ID (UUID)."),
  name: field(Schema.String, "Name. The API can't read the table's rows."),
};

export const LookupTableSchema = Schema.Struct({ ...LookupTableFields, readAt })
  .annotate({
    description:
      "Lookup tables of the project. A table whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type LookupTable = Schema.Schema.Type<typeof LookupTableSchema>;

export const WarehouseImportFields = {
  id: field(Long, "Import ID."),
  import_type: field(Schema.String, "What it imports, such as events, people or groups."),
  sync_mode: field(Schema.String, "How it syncs, such as `append` or `mirror`."),
  created: field(Schema.DateFromString, "When it was made."),
  creator_id: field(Long, "User ID of who made it."),
  creator_name: field(Schema.String, "Name of who made it."),
  creator_email: field(Schema.String, "Email of who made it."),
  warehouse_source_id: field(Long, "ID of the warehouse connection."),
  table_params: field(Json, "JSON of the source table and column settings."),
  paused: field(Schema.Boolean, "Whether it is paused."),
  run_every: field(Long, "Nanoseconds between runs. 0 when it only runs on request."),
  last_dispatch: field(Schema.NullOr(Long), "Unix time of the last run."),
  is_deleted: field(Schema.Boolean, "Whether it was deleted."),
};

export const WarehouseImportSchema = Schema.Struct({ ...WarehouseImportFields, readAt })
  .annotate({
    description:
      "Imports from a data warehouse into Mixpanel. An import whose `readAt` is older than the newest `readAt` was removed.",
  })
  .pipe(Iceberg.identifier("id"));

export type WarehouseImport = Schema.Schema.Type<typeof WarehouseImportSchema>;
