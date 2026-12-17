import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { Base, field, Json, key, Optional, readAt } from "./shared";

export const CustomObjectFields = {
  ...Base,
  category_id: field(Optional(Schema.String), "The category of the custom object"),
  enable_history: field(
    Optional(Schema.Boolean),
    "Whether to record the history of the custom object",
  ),
  name: field(Optional(Schema.String), "The name of the custom object"),
  plural_label: field(Optional(Schema.String), "The plural label of the custom object"),
  api_name: field(Optional(Schema.String), "The api name of the custom object"),
  description: field(Optional(Schema.String), "The description of the custom object"),
  managed_package_install_id: field(
    Optional(Schema.String),
    "The id of the package which the custom object belongs to",
  ),
  native_category_id: field(
    Optional(Schema.String),
    "The native category of the custom object if belongs to",
  ),
  owner_id: field(Optional(Schema.String), "The id of the owner for the custom object"),
};

export const CustomObjectSchema = Schema.Struct({ ...CustomObjectFields, readAt })
  .annotate({ description: "Custom objects defined in the company." })
  .pipe(Iceberg.identifier("id"));

export const CustomObjectFieldFields = {
  ...Base,
  api_name: field(Optional(Schema.String), "The api name of the custom object field"),
  custom_object: field(Optional(Schema.String), "The custom object which the field belongs to"),
  data_type: field(Schema.optionalKey(Json), "The field type"),
  enable_history: field(Optional(Schema.Boolean), "Whether the field keeps history."),
  is_immutable: field(Optional(Schema.Boolean), "Whether the field can't be changed."),
  is_standard: field(Optional(Schema.Boolean), "whether the field is standard field"),
  is_unique: field(
    Optional(Schema.Boolean),
    "This field specifies whether a particular column value has unique values",
  ),
  name: field(Optional(Schema.String), "The name of the custom object field"),
  description: field(Optional(Schema.String), "The description of the custom object field"),
  managed_package_install_id: field(
    Optional(Schema.String),
    "The id of the package which the custom object field belongs to",
  ),
};

export const CustomObjectFieldSchema = Schema.Struct({
  ...CustomObjectFieldFields,
  key,
  readAt,
})
  .annotate({ description: "Fields of each custom object." })
  .pipe(Iceberg.identifier("key"));

export const ObjectCategoryFields = {
  ...Base,
  name: field(Optional(Schema.String), "The name of the Custom Category"),
  description: field(Optional(Schema.String), "The description of the Custom Category"),
};

export const ObjectCategorySchema = Schema.Struct({ ...ObjectCategoryFields, readAt })
  .annotate({ description: "Categories that group custom objects." })
  .pipe(Iceberg.identifier("id"));

const Role = Schema.Struct({
  id: field(Optional(Schema.String), "Role ID."),
  display_value: field(Optional(Schema.String), "Display name."),
});

/** The fixed fields of a record. The others are the company's own fields, kept in `values`. */
export const CustomObjectRecordFields = {
  ...Base,
  name: field(Optional(Schema.String), "The name of the custom object datarow"),
  created_by: field(Optional(Role), "Who created the record."),
  external_id: field(Optional(Schema.String), "The external id of the custom object datarow"),
  last_modified_by: field(Optional(Role), "Who last changed the record."),
  owner_role: field(Optional(Role), "Owner of the record."),
  system_updated_at: field(
    Optional(Schema.String),
    "The timestamp when the record was last updated by the system.",
  ),
};

export const CustomObjectRecordSchema = Schema.Struct({
  ...CustomObjectRecordFields,
  custom_object: field(Schema.String, "API name of the custom object."),
  values: field(
    Schema.ReadonlyMap(Schema.String, Schema.String),
    "The company's own fields, by API name. Each value is JSON.",
  ),
  key,
  readAt,
})
  .annotate({ description: "Records of each custom object." })
  .pipe(Iceberg.identifier("key"));
