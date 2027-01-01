# Intercom producer

- Auth: access token of a private app in the workspace's Developer Hub. Read
  permissions only.
- Webhooks: optional, signed with the app's client secret (`X-Hub-Signature`,
  HMAC-SHA1 of the raw body). Each one reads its record again by ID, except
  `content_stat.*`, `event.created` and deletes, which only come in the
  webhook. Lists without an update time are read again in full.
- API version: 2.18 (`apiVersion` in `src/client/client.ts`).

## Rules

- Keep one `Fetch.changes` per table, even for tables read per conversation.
  A `Fetch.feed` parks every table when one fails, and some endpoints depend
  on the plan.
- Search by `updated_at` looks back 15 minutes, so a record saved during a
  read isn't missed. Rows are idempotent by version, so repeats are fine.
- The company search compares `updated_at` by UTC day, not by second as the
  docs say (checked live on 2.18). `Search.updatedAt` makes us search whole
  days and keep the exact range in code.
- `GET /conversations/{id}` shows only the 500 newest parts. Send `page` to
  read them all, oldest first.
- Lists page in four ways (`starting_after`, page numbers in `pages` or at the
  top, or a `next` URL). `client.list` handles all of them.
- Conversations can't be restored, so only deletes send `_af_deleted`. Contacts
  can be unarchived, and a deleted company is kept with its contacts detached
  until one is attached again, so both send `false` too. Tickets have no
  `_af_deleted`: no list or webhook tells us a ticket was deleted.
- Intercom keeps a ticket as a conversation with the same ID, so tickets also
  appear in `conversations` and the per-conversation tables.

## VCR

Record on a test workspace with only `@example.com` contacts. Replace teammate
names and emails, and the workspace ID, after recording.
