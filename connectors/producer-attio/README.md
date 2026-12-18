# Attio producer

Syncs one Attio workspace: people, companies, deals, users, workspaces and
custom object records, list entries, activity records (such as phone calls),
notes, tasks, comments, meetings and call recordings with transcripts. It also
syncs the setup: workspace members, objects, lists, attributes, select options,
statuses, views, activity types and webhooks.

## Config

| Variable        | Required | Default |
| --------------- | -------- | ------- |
| `ATTIO_API_KEY` | yes      | none    |

## Setup

1. In Attio, open **Workspace settings > Developers** and click
   **+ New access token**. You need to be a workspace admin.
2. Set these scopes to **Read**: `object_configuration`, `record_permission`,
   `list_configuration`, `list_entry`, `user_management`, `note`, `task`,
   `comment`, `meeting`, `call_recording`, `activity_configuration`,
   `activity_record` and `webhook`.
3. Copy the token into `ATTIO_API_KEY`.

A missing scope makes only its tables fail. Tokens don't expire. Deals, users
and workspaces are objects you turn on in Attio. If one is off, only its table
fails.

## Data

- Attio has no update time and no delete feed, so every table is read in full
  on a timer. If nothing changed, nothing is written. A row whose `readAt` is
  older than the newest in its table was deleted.
- Records, list entries, activity records, notes, tasks and meetings are read
  every 10 minutes. Setup tables are read every hour.
- `comments` and `call_recordings` are read once a day. Attio lists comments
  only per record or list entry, and recordings only per meeting, so these
  take one call each.
- `values` (and `entry_values` on list entries) maps each attribute's slug to
  the JSON of its active values, as Attio returns them. This keeps custom
  attributes and every value type.
- All custom objects share `custom_object_records`. `object` is the object's
  slug.
- Webhooks are stored without their secret.
- Records, notes, comments, meetings and transcripts hold names, emails, phone
  numbers and free text.

## Limits

- Attio allows 100 reads a second per workspace, shared with other apps. The
  connector reads at 25 a second, and notes at 8 (their limit is 10). It
  waits when Attio says to.
- Webhooks aren't used. Changes show up within 10 minutes.
- Comments take one call per record and list entry, so about 70 minutes a day
  for 100,000 records.

## Demo data

`pnpm demo --size 8MiB` writes made-up Attio data without credentials. See the
Connector Kit README for the flags and the variables it needs.

The workspace, its members, objects, the Key accounts list, attributes,
choices, views, the phone call activity and a webhook are written once. Each
group is one company, about 4 a day going back, with its people, a deal, a
phone call, a note, a task, a comment and a meeting. Won deals add a product
workspace, a user, a project and a Key accounts entry. Some meetings have a
recording.

## Local development

```bash
cd connectors/producer-attio
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
