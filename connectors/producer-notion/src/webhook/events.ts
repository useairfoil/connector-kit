const pageContent = ["page.created", "page.content_updated", "page.moved", "page.undeleted"];

/** Event types each table reads again on. Notion sends only IDs. */
export const webhookSubscriptions = [
  {
    resource: "pages",
    types: [
      ...pageContent,
      "page.properties_updated",
      "page.deleted",
      "page.locked",
      "page.unlocked",
    ],
  },
  { resource: "blocks", types: pageContent },
  { resource: "page_markdown", types: pageContent },
  { resource: "comments", types: ["comment.created", "comment.updated", "comment.deleted"] },
  {
    resource: "data_sources",
    types: [
      "data_source.created",
      "data_source.schema_updated",
      "data_source.moved",
      "data_source.deleted",
      "data_source.undeleted",
    ],
  },
  {
    resource: "databases",
    types: [
      "database.created",
      "database.moved",
      "database.deleted",
      "database.undeleted",
      "data_source.created",
      "data_source.deleted",
      "data_source.undeleted",
    ],
  },
  { resource: "views", types: ["view.created", "view.updated", "view.deleted"] },
] as const;
