import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { editFields, editKeys, field, Optional, Parent, readAt, Time, UserId } from "./shared";

const childReadAt = readAt(
  "All rows of one page share it. A row with an older `readAt` than the newest for its page was deleted.",
);

const BlockFields = {
  id: field(Schema.String, "Block ID."),
  parent: field(Parent, "The page or block it sits under."),
  type: field(Schema.String, "Block type, such as `paragraph`, `to_do` or `table_row`."),
  has_children: field(Schema.Boolean, "Whether it has blocks under it."),
  ...editFields,
};

export const BlockApi = Schema.Struct(BlockFields).pipe(Schema.encodeKeys(editKeys));

export const BlockSchema = Schema.Struct({
  ...BlockFields,
  page_id: field(Schema.String, "Page in `pages` the block is on."),
  position: field(Schema.Int, "Order under its parent, from 0."),
  content: field(
    Optional(Schema.String),
    "The block's type-specific value, as JSON, such as its rich text, checked state or file.",
  ),
  plain_text: field(Optional(Schema.String), "Its rich text as plain text, if it has any."),
  readAt: childReadAt,
})
  .annotate({
    description:
      "Content blocks of each page, nested. Child pages and databases are in their own tables.",
  })
  .pipe(Iceberg.identifier("id"));

const CommentParent = Schema.Struct({
  type: field(Schema.String, "`page_id` or `block_id`."),
  page_id: field(Optional(Schema.String), "Page in `pages` it is on."),
  block_id: field(Optional(Schema.String), "Block in `blocks` it is on."),
});

const CommentFields = {
  id: field(Schema.String, "Comment ID."),
  parent: field(CommentParent, "The page or block it is on."),
  discussion_id: field(Schema.String, "Discussion thread it is part of."),
  property_id: field(
    Optional(Schema.String),
    "Property it is on, for a comment on a database cell.",
  ),
  display_name: field(
    Optional(Schema.Struct({ type: Schema.String, resolved_name: Optional(Schema.String) })),
    "Name shown on the comment: `user`, `integration` or `custom`.",
  ),
  created_time: field(Time, "Created."),
  last_edited_time: field(Time, "Last edited."),
  created_by_id: field(UserId, "User in `users` who wrote it."),
};

export const CommentApi = Schema.Struct({
  ...CommentFields,
  rich_text: Schema.Array(Schema.Unknown),
  attachments: Optional(Schema.Unknown),
}).pipe(Schema.encodeKeys({ created_by_id: "created_by" }));

export const CommentSchema = Schema.Struct({
  ...CommentFields,
  page_id: field(Schema.String, "Page in `pages` the comment is on."),
  rich_text: field(Schema.String, "Rich text, as JSON."),
  plain_text: field(Schema.String, "Text."),
  attachments: field(Optional(Schema.String), "Attached files, as JSON."),
  readAt: childReadAt,
})
  .annotate({ description: "Open comments on pages and blocks. Resolved comments can't be read." })
  .pipe(Iceberg.identifier("id"));
