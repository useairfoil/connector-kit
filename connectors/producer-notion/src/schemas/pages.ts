import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { deleted, editFields, editKeys, field, Json, Optional, Parent, readAt } from "./shared";

const PageFields = {
  id: field(Schema.String, "Page ID."),
  parent: field(Parent, "Where the page sits. Rows of a database have a `data_source_id`."),
  url: field(Schema.String, "Link to the page in Notion."),
  public_url: field(Optional(Schema.String), "Link to the page on the web, if it is published."),
  icon: field(Optional(Json), "Icon, as JSON: an emoji, a Notion icon, a custom emoji or a file."),
  cover: field(Optional(Json), "Cover image, as JSON."),
  is_locked: field(Optional(Schema.Boolean), "Whether the page is locked from editing."),
  is_archived: field(
    Optional(Schema.Boolean),
    "Whether the page is archived. Archived pages are kept, unlike pages in the trash.",
  ),
  ...editFields,
};

export const PageApi = Schema.Struct({
  ...PageFields,
  properties: Schema.Record(Schema.String, Schema.Unknown),
  _af_deleted: Schema.Boolean,
}).pipe(Schema.encodeKeys({ ...editKeys, _af_deleted: "in_trash" }));

export type PageApi = typeof PageApi.Type;

export const PageSchema = Schema.Struct({
  ...PageFields,
  title: field(Schema.String, "Title as plain text."),
  properties: field(
    Schema.ReadonlyMap(Schema.String, Schema.String),
    "Property values by name, each as the JSON of its Notion value. A page outside a database has only its title. Column types are in `data_sources.properties`.",
  ),
  readAt: readAt("A newer read replaces the row."),
  _af_deleted: deleted,
})
  .annotate({ description: "Pages, including every row of every database." })
  .pipe(Iceberg.identifier("id"));

export const PageMarkdownApi = Schema.Struct({
  markdown: Schema.String,
  truncated: Schema.Boolean,
  unknown_block_ids: Schema.Array(Schema.String),
});

export const PageMarkdownSchema = Schema.Struct({
  page_id: field(Schema.String, "Page in `pages`."),
  markdown: field(Schema.String, "Page content as Notion-flavored Markdown."),
  truncated: field(
    Schema.Boolean,
    "Whether Notion left out blocks it could not load (about 20,000 blocks) or share.",
  ),
  unknown_block_ids: field(
    Schema.Array(Schema.String),
    "Blocks left out of the Markdown, shown as `<unknown>` tags.",
  ),
  readAt: readAt("A newer read replaces the row."),
})
  .annotate({ description: "The content of each page as Markdown." })
  .pipe(Iceberg.identifier("page_id"));
