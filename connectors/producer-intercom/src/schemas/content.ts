import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Id, Json, Optional, readAt, StringMap, Time } from "./shared";

const created = field(Optional(Time), "Created.");
const updated = field(Optional(Time), "Last changed.");
const audienceIds = field(Optional(Schema.Array(Id)), "Audiences in `audiences` that see it.");

export const HelpCenterFields = {
  id: field(Schema.String, "Help center ID."),
  identifier: field(Optional(Schema.String), "Identifier in its URL."),
  display_name: field(Optional(Schema.String), "Name."),
  url: field(Optional(Schema.String), "URL."),
  custom_domain: field(Optional(Schema.String), "Custom domain."),
  website_turned_on: field(Optional(Schema.Boolean), "Whether the site is live."),
  default: field(Optional(Schema.Boolean), "Whether it is the default help center."),
  locales: field(Optional(Schema.Array(Schema.String)), "Languages."),
  created_at: created,
  updated_at: updated,
};
export const HelpCenterSchema = Schema.Struct({ ...HelpCenterFields, readAt })
  .annotate({ description: "Help centers." })
  .pipe(Iceberg.identifier("id"));

export const CollectionFields = {
  id: field(Schema.String, "Collection ID."),
  name: field(Optional(Schema.String), "Name in the default language."),
  description: field(Optional(Schema.String), "Description in the default language."),
  url: field(Optional(Schema.String), "URL."),
  icon: field(Optional(Schema.String), "Icon."),
  order: field(Optional(Schema.Int), "Position."),
  default_locale: field(Optional(Schema.String), "Default language."),
  parent_id: field(Optional(Id), "Parent collection, for nested ones."),
  help_center_id: field(Optional(Id), "Help center in `help_centers`."),
  translated_content: field(Optional(Json), "Name and description per language, as JSON."),
  created_at: created,
  updated_at: updated,
};
export const CollectionSchema = Schema.Struct({ ...CollectionFields, readAt })
  .annotate({ description: "Help center collections, which group articles." })
  .pipe(Iceberg.identifier("id"));

export const RedirectFields = {
  id: field(Schema.String, "Redirect ID."),
  help_center_id: field(Optional(Id), "Help center in `help_centers`."),
  from_url: field(Optional(Schema.String), "Old URL."),
  locale: field(Optional(Schema.String), "Language."),
  target_type: field(Optional(Schema.String), "`article`, `collection` or `help_center`."),
  target_id: field(Optional(Id), "Where it goes."),
  created_at: created,
  updated_at: updated,
};
export const RedirectSchema = Schema.Struct({ ...RedirectFields, readAt })
  .annotate({ description: "Help center redirects from old URLs." })
  .pipe(Iceberg.identifier("id"));

export const ArticleFields = {
  id: field(Schema.String, "Article ID."),
  title: field(Optional(Schema.String), "Title in the default language."),
  description: field(Optional(Schema.String), "Description."),
  body: field(Optional(Schema.String), "Text, as HTML."),
  body_markdown: field(Optional(Schema.String), "Text, as Markdown."),
  author_id: field(Optional(Id), "Admin in `admins` shown as author."),
  created_by_id: field(Optional(Id), "Admin who made it."),
  updated_by_id: field(Optional(Id), "Admin who last changed it."),
  state: field(Optional(Schema.String), "`published` or `draft`."),
  url: field(Optional(Schema.String), "URL."),
  parent_ids: field(Optional(Schema.Array(Id)), "Collections in `help_center_collections`."),
  folder_id: field(Optional(Id), "Folder in `folders`."),
  default_locale: field(Optional(Schema.String), "Default language."),
  has_unpublished_changes: field(Optional(Schema.Boolean), "Whether a draft waits."),
  draft_updated_at: field(Optional(Time), "Draft last changed."),
  scheduled_publish_at: field(Optional(Time), "Scheduled to publish."),
  scheduled_unpublish_at: field(Optional(Time), "Scheduled to unpublish."),
  audience_ids: audienceIds,
  help_center_audience: field(Optional(Json), "Who can see it in the help center, as JSON."),
  ai_chatbot_availability: field(Optional(Schema.Boolean), "Whether Fin can use it."),
  ai_copilot_availability: field(Optional(Schema.Boolean), "Whether Copilot can use it."),
  ai_sales_agent_availability: field(
    Optional(Schema.Boolean),
    "Whether the sales agent can use it.",
  ),
  exclude_from_article_suggestions: field(Optional(Schema.Boolean), "Left out of suggestions."),
  translated_content: field(Optional(Json), "Content per language, as JSON."),
  tags: field(Optional(Json), "Tags, as JSON."),
  statistics: field(Optional(Json), "Views, reactions and conversations, as JSON."),
  created_at: created,
  updated_at: updated,
};
export const ArticleSchema = Schema.Struct({ ...ArticleFields, readAt })
  .annotate({ description: "Help center articles." })
  .pipe(Iceberg.identifier("id"));

export const ArticleVersionApi = Schema.Struct({
  id: field(Schema.String, "Version ID."),
  article_id: field(Schema.String, "Article in `articles`."),
  title: field(Optional(Schema.String), "Title."),
  description: field(Optional(Schema.String), "Description."),
  author_id: field(Optional(Id), "Admin in `admins` shown as author."),
  created_by_id: field(Optional(Id), "Admin who saved it."),
  created_via: field(Optional(Schema.String), "How it was saved."),
  from_version_id: field(Optional(Schema.String), "Version it was made from."),
  state: field(Optional(Schema.String), "`published` or `draft`."),
  created_at: field(Time, "Saved."),
});
export const ArticleVersionSchema = Schema.Struct({ ...ArticleVersionApi.fields, readAt })
  .annotate({ description: "Saved versions of articles." })
  .pipe(Iceberg.identifier("id"));

export const InternalArticleFields = {
  id: field(Id, "Internal article ID."),
  title: field(Optional(Schema.String), "Title."),
  body: field(Optional(Schema.String), "Text, as HTML."),
  body_markdown: field(Optional(Schema.String), "Text, as Markdown."),
  owner_id: field(Optional(Id), "Admin in `admins` who owns it."),
  author_id: field(Optional(Id), "Admin shown as author."),
  locale: field(Optional(Schema.String), "Language."),
  folder_id: field(Optional(Id), "Folder in `folders`."),
  audience_ids: audienceIds,
  ai_chatbot_availability: field(Optional(Schema.Boolean), "Whether Fin can use it."),
  ai_copilot_availability: field(Optional(Schema.Boolean), "Whether Copilot can use it."),
  ai_sales_agent_availability: field(
    Optional(Schema.Boolean),
    "Whether the sales agent can use it.",
  ),
  tags: field(Optional(Json), "Tags, as JSON."),
  created_at: created,
  updated_at: updated,
};
export const InternalArticleSchema = Schema.Struct({ ...InternalArticleFields, readAt })
  .annotate({ description: "Articles only teammates and AI can see." })
  .pipe(Iceberg.identifier("id"));

export const FolderFields = {
  id: field(Id, "Folder ID."),
  name: field(Schema.String, "Name."),
  description: field(Optional(Schema.String), "Description."),
  emoji: field(Optional(Schema.String), "Emoji."),
  parent_folder_id: field(Optional(Id), "Parent folder."),
  content_count: field(Optional(Schema.Int), "Items in it."),
  created_at: created,
  updated_at: updated,
};
export const FolderSchema = Schema.Struct({ ...FolderFields, readAt })
  .annotate({ description: "Folders for articles and other content." })
  .pipe(Iceberg.identifier("id"));

export const SnippetFields = {
  id: field(Schema.String, "Snippet ID."),
  title: field(Optional(Schema.String), "Title."),
  locale: field(Optional(Schema.String), "Language."),
  body_markdown: field(Optional(Schema.String), "Text, as Markdown."),
  json_blocks: field(Optional(Json), "Text, as blocks in JSON."),
  ai_chatbot_availability: field(Optional(Schema.Boolean), "Whether Fin can use it."),
  ai_copilot_availability: field(Optional(Schema.Boolean), "Whether Copilot can use it."),
  ai_sales_agent_availability: field(
    Optional(Schema.Boolean),
    "Whether the sales agent can use it.",
  ),
  audience_ids: audienceIds,
  created_at: created,
  updated_at: updated,
};
export const SnippetSchema = Schema.Struct({ ...SnippetFields, readAt })
  .annotate({ description: "Content snippets that Fin and Copilot use." })
  .pipe(Iceberg.identifier("id"));

export const DynamicContentFields = {
  id: field(Schema.String, "Dynamic content ID."),
  name: field(Optional(Schema.String), "Name."),
  key: field(Optional(Schema.String), "Key used in content."),
  content_type: field(Optional(Schema.String), "`inline` or `block`."),
  default_locale: field(Optional(Schema.String), "Default language."),
  variations: field(Optional(Json), "Text per language and brand, as JSON."),
  created_at: created,
  updated_at: updated,
};
export const DynamicContentSchema = Schema.Struct({ ...DynamicContentFields, readAt })
  .annotate({ description: "Content with a variation for each language or brand." })
  .pipe(Iceberg.identifier("id"));

export const NewsItemFields = {
  id: field(Schema.String, "News item ID."),
  title: field(Optional(Schema.String), "Title."),
  body: field(Optional(Schema.String), "Text, as HTML."),
  sender_id: field(Optional(Id), "Admin in `admins` who sends it."),
  state: field(Optional(Schema.String), "`draft` or `live`."),
  newsfeed_assignments: field(
    Optional(Json),
    "Newsfeeds in `newsfeeds` it is in, and when it was published there, as JSON.",
  ),
  labels: field(Optional(Schema.Array(Schema.String)), "Labels."),
  cover_image_url: field(Optional(Schema.String), "Cover image URL."),
  reactions: field(Optional(Schema.Array(Schema.String)), "Reactions offered."),
  deliver_silently: field(Optional(Schema.Boolean), "Whether it is sent without a notice."),
  published_at: field(Optional(Time), "Published."),
  created_at: created,
  updated_at: updated,
};
export const NewsItemSchema = Schema.Struct({ ...NewsItemFields, readAt })
  .annotate({ description: "News items." })
  .pipe(Iceberg.identifier("id"));

export const NewsfeedFields = {
  id: field(Schema.String, "Newsfeed ID."),
  name: field(Schema.String, "Name."),
  created_at: created,
  updated_at: updated,
};
export const NewsfeedSchema = Schema.Struct({ ...NewsfeedFields, readAt })
  .annotate({ description: "Newsfeeds that hold news items." })
  .pipe(Iceberg.identifier("id"));

export const ExternalPageFields = {
  id: field(Schema.String, "External page ID."),
  title: field(Optional(Schema.String), "Title."),
  html: field(Optional(Schema.String), "Content, as HTML."),
  url: field(Optional(Schema.String), "URL."),
  locale: field(Optional(Schema.String), "Language."),
  source_id: field(Optional(Id), "Source in `content_import_sources`."),
  external_id: field(Optional(Schema.String), "ID in the source system."),
  audience_ids: audienceIds,
  ai_agent_availability: field(Optional(Schema.Boolean), "Whether Fin can use it."),
  ai_copilot_availability: field(Optional(Schema.Boolean), "Whether Copilot can use it."),
  ai_sales_agent_availability: field(
    Optional(Schema.Boolean),
    "Whether the sales agent can use it.",
  ),
  fin_availability: field(Optional(Schema.Boolean), "Whether Fin can use it."),
  tags: field(Optional(Json), "Tags, as JSON."),
  last_ingested_at: field(Optional(Time), "Last read by Intercom."),
  created_at: created,
  updated_at: updated,
};
export const ExternalPageSchema = Schema.Struct({ ...ExternalPageFields, readAt })
  .annotate({ description: "Outside pages Intercom imported for Fin and Copilot." })
  .pipe(Iceberg.identifier("id"));

export const ContentImportSourceFields = {
  id: field(Id, "Source ID."),
  url: field(Optional(Schema.String), "URL it imports from."),
  status: field(Optional(Schema.String), "`active`, `deactivated` or `deletion_in_progress`."),
  sync_behavior: field(Optional(Schema.String), "`api`, `automatic` or `manual`."),
  audience_ids: audienceIds,
  last_synced_at: field(Optional(Time), "Last import."),
  created_at: created,
  updated_at: updated,
};
export const ContentImportSourceSchema = Schema.Struct({ ...ContentImportSourceFields, readAt })
  .annotate({ description: "Places Intercom imports pages from for Fin and Copilot." })
  .pipe(Iceberg.identifier("id"));

export const DataConnectorFields = {
  id: field(Schema.String, "Data connector ID."),
  name: field(Schema.String, "Name."),
  description: field(Optional(Schema.String), "Description."),
  internal_description: field(Optional(Schema.String), "Note for teammates."),
  state: field(Optional(Schema.String), "`live` or `draft`."),
  http_method: field(Optional(Schema.String), "HTTP method it calls with."),
  enforce_auth: field(Optional(Schema.Boolean), "Whether the contact must be signed in."),
  direct_fin_usage: field(Optional(Schema.Boolean), "Whether Fin can call it."),
  created_by_admin_id: field(Optional(Id), "Admin in `admins` who made it."),
  updated_by_admin_id: field(Optional(Id), "Admin who last changed it."),
  created_at: created,
  updated_at: updated,
};
export const DataConnectorSchema = Schema.Struct({ ...DataConnectorFields, readAt })
  .annotate({ description: "Data connectors: outside API calls that Fin and workflows make." })
  .pipe(Iceberg.identifier("id"));

export const DataConnectorVersionApi = Schema.Struct({
  entity_version_id: field(Id, "Version ID."),
  status: field(Optional(Schema.String), "`live`, `paused`, `draft` or `previously_live`."),
  note: field(Optional(Schema.String), "Note saved with it."),
  author: field(
    Optional(Schema.Struct({ id: Optional(Id), name: Optional(Schema.String) })),
    "Admin who saved it.",
  ),
  created_at: field(Optional(Time), "Saved."),
  definition: field(Optional(Json), "The connector's setup at this version, as JSON."),
});
export const DataConnectorVersionSchema = Schema.Struct({
  ...DataConnectorVersionApi.fields,
  data_connector_id: field(Schema.String, "Data connector in `data_connectors`."),
  readAt,
})
  .annotate({ description: "Saved versions of data connectors." })
  .pipe(Iceberg.identifier("entity_version_id"));

export const DataConnectorExecutionApi = Schema.Struct({
  id: field(Schema.String, "Run ID."),
  data_connector_id: field(Schema.String, "Data connector in `data_connectors`."),
  success: field(Optional(Schema.Boolean), "Whether it worked."),
  http_status: field(Optional(Schema.Int), "HTTP status it got."),
  http_method: field(Optional(Schema.String), "HTTP method."),
  error_type: field(Optional(Schema.String), "Kind of error."),
  error_message: field(Optional(Schema.String), "Error message."),
  execution_time_ms: field(Optional(Schema.Finite), "Time taken, in milliseconds."),
  source_type: field(Optional(Schema.String), "What called it, such as `workflow` or `fin`."),
  source_id: field(Optional(Schema.String), "ID of what called it."),
  conversation_id: field(Optional(Schema.String), "Conversation in `conversations`."),
  request_url: field(Optional(Schema.String), "URL it called."),
  created_at: field(Time, "When it ran."),
});
export const DataConnectorExecutionSchema = DataConnectorExecutionApi.annotate({
  description: "Each run of a data connector. Request and response bodies are left out.",
}).pipe(Iceberg.identifier("id"));

export const CustomObjectInstanceApi = Schema.Struct({
  id: field(Schema.String, "Instance ID. Unique within its type."),
  type: field(Schema.String, "Custom object type, as set in `INTERCOM_CUSTOM_OBJECTS`."),
  external_id: field(Optional(Schema.String), "ID in the outside system."),
  external_created_at: field(Optional(Time), "Created in the outside system."),
  external_updated_at: field(Optional(Time), "Last changed in the outside system."),
  custom_attributes: field(
    Optional(StringMap),
    "Attributes by name. Values that aren't text are JSON.",
  ),
  created_at: created,
  updated_at: updated,
});
export const CustomObjectInstanceSchema = Schema.Struct({
  key: field(Schema.String, "`type` and `id`."),
  ...CustomObjectInstanceApi.fields,
  readAt,
})
  .annotate({
    description: "Instances of the custom object types set in `INTERCOM_CUSTOM_OBJECTS`.",
  })
  .pipe(Iceberg.identifier("key"));

export const ContentStatSchema = Schema.Struct({
  id: field(Schema.String, "Stat ID."),
  content_type: field(Schema.String, "Content, such as `email`, `chat`, `post` or `survey`."),
  content_id: field(Optional(Id), "Content ID. Each A/B version has its own."),
  content_title: field(Optional(Schema.String), "Content title."),
  stat_type: field(Schema.String, "What happened, such as `receipt`, `open`, `click` or `answer`."),
  ruleset_id: field(Optional(Id), "Outbound message it belongs to."),
  ruleset_version_id: field(Optional(Id), "Version of the outbound message."),
  receipt_id: field(Optional(Id), "Receipt it belongs to."),
  series_id: field(Optional(Id), "Series it is part of."),
  series_title: field(Optional(Schema.String), "Series title."),
  node_id: field(Optional(Id), "Step in the series."),
  tag_ids: field(Schema.Array(Schema.String), "Tags in `tags` on the content."),
  contact_id: field(Optional(Schema.String), "Contact in `contacts` it was sent to."),
  company_id: field(
    Optional(Schema.String),
    "Company in `companies`, when the audience used companies.",
  ),
  answers: field(
    Optional(Json),
    "Survey answers: one for `answer`, all for `completion`, as JSON.",
  ),
  created_at: field(Time, "When it happened."),
})
  .annotate({
    description:
      "Receipts, opens, clicks, replies, goals and survey answers for outbound content. Only webhooks send these, so the table starts when webhooks are set up.",
  })
  .pipe(Iceberg.identifier("id"));
