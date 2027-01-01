# Intercom producer

Syncs one Intercom workspace: contacts, companies, conversations with their
parts and calls, tickets, data events, the workspace setup, help center and AI
content. It uses API version 2.18.

Records with an update time are searched every 5 minutes for changes. Lists
with no update time are read in full every hour. Webhooks are optional. They
make changes land in seconds, and they are the only source of `content_stats`.

## Config

| Variable                  | Required | Default |
| ------------------------- | -------- | ------- |
| `INTERCOM_ACCESS_TOKEN`   | yes      | none    |
| `INTERCOM_REGION`         | no       | `us`    |
| `INTERCOM_CUSTOM_OBJECTS` | no       | none    |
| `INTERCOM_CLIENT_SECRET`  | no       | none    |

`INTERCOM_REGION` is `us`, `eu` or `au`, where the workspace is hosted.
`INTERCOM_CUSTOM_OBJECTS` takes custom object names split by commas, such as
`Order,Booking`. Intercom has no list of them. `INTERCOM_CLIENT_SECRET` turns
on webhooks.

## Setup

1. In the [Developer Hub](https://app.intercom.com/a/apps/_/developer-hub),
   create an app for the workspace. It stays private to the workspace.
2. Under **Authentication**, turn on the read permissions. Leave every write
   permission off. A few tables have only a "read and write" permission:
   office hours ("Read and write office hours schedules"), content import
   sources and external pages ("Read and write AI content"), and custom objects
   ("Read and write custom object instances"). Without it, those tables fail
   their check and the rest still sync. After you change permissions, use
   **Test and publish > Your workspaces > Regenerate token**.
3. Copy the access token into `INTERCOM_ACCESS_TOKEN`.
4. For webhooks, copy the client secret from **Basic info** into
   `INTERCOM_CLIENT_SECRET`. Then under **Webhooks**, add the connector's
   `/webhook` URL and pick the topics. The manifest lists the topics for each
   table.

## Data

- `conversation_parts` has every part, not only the 500 newest the API shows by
  default. Parts of a deleted conversation stay; check `conversations._af_deleted`.
- Deleted contacts and conversations come from Intercom's deleted lists, read
  every 5 minutes for conversations and once a day for contacts. Companies have
  no such list, so only the `company.deleted` webhook deletes them. Intercom
  keeps a deleted company, detaches its contacts, and sends that webhook
  later. A company with no contacts gets no webhook. Archived
  and merged-away contacts count as deleted.
- Intercom keeps a ticket as a conversation with the same ID, so tickets are
  also in `conversations`, and their parts in both `ticket_parts` and
  `conversation_parts`.
- Hourly tables carry `readAt`. All rows of one read share it, so a row with an
  older `readAt` than the newest for its table is gone.
- `custom_attributes`, `ticket_attributes` and event `metadata` are maps of
  text. Values that aren't text are JSON.
- Contacts, conversations, calls and activity logs hold names, emails, phone
  numbers, IP addresses, message bodies and call transcripts.

## Limits

- The API hides companies with no contacts.
- `data_events` only goes back 90 days. Changes read events once a day for
  contacts seen that day. The `event.created` webhook brings them sooner.
- `content_stats` has no history. It starts when webhooks are set up, so a
  webhook that never arrives is lost.
- A new note doesn't change the contact's or company's `updated_at`, so
  `contact_notes` and `company_notes` read every contact's and company's notes
  once a day. That is one call per contact and per company.
- Intercom allows 10,000 calls a minute for all private apps of a workspace.
  The connector uses at most 3,000.

## Demo data

`pnpm demo --size 8MiB` writes made-up data. The setup has the teammates,
teams, settings and help content. Each group is a customer company with 3
contacts, 2 conversations with their parts, a call, a ticket and stats.

## Local development

```bash
cd connectors/producer-intercom
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
