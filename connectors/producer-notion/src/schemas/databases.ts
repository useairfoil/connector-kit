import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema, SchemaTransformation } from "effect";

import {
  editFields,
  editKeys,
  field,
  Json,
  JsonMap,
  Optional,
  Parent,
  PlainText,
  readAt,
  snapshotReadAt,
  Time,
  UserId,
} from "./shared";

/** Trashed rows are sent with `_af_deleted: true`, so a restore shows up too. */
const trashed = field(Schema.Boolean, "Whether it is in the trash.");

const DataSourceFields = {
  id: field(Schema.String, "Data source ID."),
  parent: field(Parent, "The database it belongs to."),
  title: field(PlainText, "Name."),
  description: field(PlainText, "Description."),
  properties: field(
    JsonMap,
    "Columns by name, each as the JSON of its Notion property: its `id`, `type` and options.",
  ),
  database_type: field(Optional(Schema.String), "Typed database kind, such as `tasks`."),
  icon: field(Optional(Json), "Icon, as JSON."),
  url: field(Optional(Schema.String), "Link in Notion."),
  ...editFields,
  _af_deleted: trashed,
};

export const DataSourceApi = Schema.Struct(DataSourceFields).pipe(
  Schema.encodeKeys({ ...editKeys, _af_deleted: "in_trash" }),
);

export const DataSourceSchema = Schema.Struct({ ...DataSourceFields, readAt: snapshotReadAt })
  .annotate({
    description:
      "Data sources: the tables inside databases, with their columns. Rows are in `pages`.",
  })
  .pipe(Iceberg.identifier("id"));

const DataSourceIds = Schema.Array(Schema.Struct({ id: Schema.String })).pipe(
  Schema.decodeTo(
    Schema.Array(Schema.String),
    SchemaTransformation.transform({
      decode: (sources): ReadonlyArray<string> => sources.map(({ id }) => id),
      encode: (ids) => ids.map((id) => ({ id })),
    }),
  ),
);

const DatabaseFields = {
  id: field(Schema.String, "Database ID."),
  parent: field(Parent, "The page or block it sits in."),
  title: field(PlainText, "Name."),
  description: field(PlainText, "Description."),
  data_source_ids: field(DataSourceIds, "Its data sources in `data_sources`."),
  is_inline: field(Schema.Boolean, "Whether it shows inside a page, not as its own page."),
  is_locked: field(Optional(Schema.Boolean), "Whether it is locked from editing."),
  database_type: field(Optional(Schema.String), "Typed database kind, such as `tasks`."),
  icon: field(Optional(Json), "Icon, as JSON."),
  cover: field(Optional(Json), "Cover image, as JSON."),
  url: field(Schema.String, "Link in Notion."),
  public_url: field(Optional(Schema.String), "Link on the web, if it is published."),
  created_time: field(Time, "Created. Rounded down to the minute."),
  last_edited_time: field(Time, "Last edited. Rounded down to the minute."),
  _af_deleted: trashed,
};

export const DatabaseApi = Schema.Struct(DatabaseFields).pipe(
  Schema.encodeKeys({ data_source_ids: "data_sources", _af_deleted: "in_trash" }),
);

export const DatabaseSchema = Schema.Struct({ ...DatabaseFields, readAt: snapshotReadAt })
  .annotate({ description: "Databases. Each holds one or more data sources." })
  .pipe(Iceberg.identifier("id"));

const parentReadAt = (parent: string) =>
  readAt(
    `All rows of one ${parent} share it. A row with an older \`readAt\` than the newest for its ${parent} was deleted.`,
  );

const ViewFields = {
  id: field(Schema.String, "View ID."),
  parent: field(Parent, "The database it belongs to."),
  data_source_id: field(Optional(Schema.String), "Data source in `data_sources` it shows."),
  dashboard_view_id: field(Optional(Schema.String), "Dashboard view it is a widget of."),
  name: field(Schema.String, "Name."),
  type: field(Schema.String, "Layout, such as `table`, `board` or `calendar`."),
  filter: field(Optional(Json), "Filter, as JSON."),
  sorts: field(Optional(Json), "Sorts, as JSON."),
  quick_filters: field(Optional(Json), "Quick filters, as JSON."),
  configuration: field(Optional(Json), "Layout settings, as JSON."),
  url: field(Schema.String, "Link in Notion."),
  created_time: field(Time, "Created."),
  created_by_id: field(Optional(UserId), "User in `users` who created it."),
  last_edited_time: field(Time, "Last edited."),
  last_edited_by_id: field(Optional(UserId), "User in `users` who last edited it."),
};

export const ViewApi = Schema.Struct(ViewFields).pipe(Schema.encodeKeys(editKeys));

export const ViewSchema = Schema.Struct({ ...ViewFields, readAt: parentReadAt("database") })
  .annotate({ description: "Views of each database, with their filters and layout." })
  .pipe(Iceberg.identifier("id"));

export const TemplateApi = Schema.Struct({
  id: field(Schema.String, "Template ID. The template is also a page."),
  name: field(Schema.String, "Name."),
  is_default: field(Schema.Boolean, "Whether new rows use it by default."),
});

export const TemplateSchema = Schema.Struct({
  ...TemplateApi.fields,
  data_source_id: field(Schema.String, "Data source in `data_sources`."),
  readAt: parentReadAt("data source"),
})
  .annotate({ description: "Page templates of each data source." })
  .pipe(Iceberg.identifier("id"));
