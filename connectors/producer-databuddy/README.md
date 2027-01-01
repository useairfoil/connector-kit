# Databuddy producer

Syncs raw analytics rows for every website a Databuddy API key can read: page
views and tracker events, custom events, engagement, errors, Web Vitals,
outgoing link clicks, and the website list. It reads them with Databuddy's
read-only SQL API, a day at a time, and reads the last hours again because
events can arrive late.

## Config

| Variable                   | Required | Default     |
| -------------------------- | -------- | ----------- |
| `DATABUDDY_API_KEY`        | yes      | none        |
| `DATABUDDY_START_DATE`     | no       | all history |
| `DATABUDDY_LOOKBACK_HOURS` | no       | 2           |

## Setup

1. In Databuddy, open Settings and click **Add API key** under API keys.
2. Keep only the **Read data** permission. It can't change anything.
3. Under Website access, keep organization-wide, or pick the websites to sync.
   One SQL query takes at most 50 websites, so the key can read at most 50.
4. Copy the key into `DATABUDDY_API_KEY`. Databuddy shows it only once.

## Data

- Databuddy has no row IDs. `id` is a hash of the website, the time, and every
  other column except lists and maps. Two rows that match in all of those
  become one.
- `version` is the row's time. Rows never change in Databuddy.
- Times are UTC. `DATABUDDY_START_DATE` is a UTC day.
- `custom_events` has the names of each event's properties, not the values.
  The SQL API can't read the values.
- `profile_id` is your user ID from `identify()`, and null when anonymous.
- `errors` needs the Hobby plan or above. On Free, its check fails and the
  other tables still sync.
- `websites` is read in full every 6 hours. A removed website keeps its last
  row.
- Rows deleted in Databuddy stay in the tables.
- Rows have the visitor's country, region, and city. Paths, referrers, link
  text, and error messages hold what the site puts in them, and can contain
  personal data.

## Limits

- Every 5 minutes, the connector reads again from `DATABUDDY_LOOKBACK_HOURS`
  before the last run. Events that arrive later are missed. Server events sent
  with old timestamps are the usual case, so raise it if you send them.
- Databuddy runs one SQL query at a time per organization, and 60 a minute per
  key. The connector stays within both, and waits when Databuddy is busy.
- A query stops after 20 seconds or 5 GB read. Each query reads at most one day
  of one table.

## Demo data

`pnpm demo --size 8MiB` writes made-up Databuddy data without credentials. See
the Connector Kit README for the flags and the variables it needs.

The website is written once. Each group is one visit, about every 6 minutes
going back: page views with their engagement and Web Vitals, and sometimes a
custom event, an error, or an outgoing link click. They share the visit's
`session_id` and `anonymous_id`.

## Local development

```bash
cd connectors/producer-databuddy
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
