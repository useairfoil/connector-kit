# Notion producer

Syncs one Notion workspace: pages with their properties, blocks, comments
and Markdown, databases, data sources, views and templates, users, custom
emojis, and Custom Agents with their sessions. It uses API version
`2026-12-01`.

Edited pages are found every 5 minutes. Lists with no edit time are read in
full every hour, or every day for views and emojis. Webhooks are optional.
They make page and comment changes land in seconds.

## Config

| Variable                            | Required | Default    |
| ----------------------------------- | -------- | ---------- |
| `NOTION_ACCESS_TOKEN`               | yes      | none       |
| `NOTION_PLAN`                       | no       | `standard` |
| `NOTION_WEBHOOK_VERIFICATION_TOKEN` | no       | none       |

`NOTION_PLAN` is `business` on Business and Enterprise plans. Notion allows
those 10 calls a second instead of 3.

## Setup

1. In Notion, open **Developer tools > Developer connections** and make a new
   connection with the **API token** method.
2. Under **Capabilities**, turn on **Read content**, **Read comments** and
   **Read user information including email addresses**. Turn off Update and
   Insert content. For the agents tables, also turn on **View sessions and
   interact with agents**, and add the agents under **Agent access**. That
   capability can also run agents; the connector only reads.
3. Under **Content access**, pick the pages and teamspaces to sync. The
   connector sees only those pages and what is inside them.
4. Copy the API token into `NOTION_ACCESS_TOKEN`.
5. For webhooks, add the connector's `/webhook` URL under the connection's
   **Webhooks** tab and pick the events. The manifest lists the events for
   each table. Notion then sends a verification token. The connector reports
   it to the platform; paste it back in Notion to finish, and store it as
   `NOTION_WEBHOOK_VERIFICATION_TOKEN`.

## Data

- `pages` has every page the connection can see, including every database
  row. `properties` maps each column name to the JSON of its Notion value.
  Column types are in `data_sources.properties`. Relation, people and rollup
  values with more than 25 items are read in full.
- `blocks`, `comments` and `page_markdown` are read again for each edited page.
  All rows of one page share `readAt`, so a block or comment with an older
  `readAt` than the newest for its page is gone.
- A new comment doesn't change its page's edit time, so comments also read
  every page once a day. The `comment.*` webhooks bring them sooner.
- Pages in the trash come with `_af_deleted: true`. Notion can restore them, so
  other pages send `false`.
- Hourly and daily tables carry `readAt`. All rows of one read share it, so a
  row with an older `readAt` than the newest for its table is gone.
- `users` and `pages` hold names, emails and avatars. Pages, blocks and
  comments hold whatever people wrote.

## Limits

- The agents tables need a Business or Enterprise plan. On other plans their
  check fails and the other tables still sync.
- The comments list shows only open comments. Resolved comments drop out.
- Notion rounds edit times down to the minute and its search lags, so each
  read looks back 10 minutes, and once a day every data source is queried for
  edits search missed.
- Renaming a column doesn't change its rows' edit time. The old name stays in
  `pages.properties` until a row is edited.
- Comments take one call for each page and for each block. A large workspace
  spends a good part of its call budget on the daily comments pass.
- Guests are not in the users list. Their IDs still show in pages.
- Templates and custom emojis can only be made in the Notion app.

## Demo data

`pnpm demo --size 8MiB` writes made-up data. The setup has the members, a
bot, custom emojis and an agent. Each group is a team wiki with a Tasks
database, its views and template, six tasks with blocks and comments, and an
agent session.

## Local development

```bash
cd connectors/producer-notion
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
