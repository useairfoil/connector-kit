# Amplitude producer

Syncs one Amplitude project: raw events, daily usage, user composition,
session length and revenue LTV reports, event totals, annotations, Taxonomy,
cohorts and their members, lookup tables, Experiment flags, experiments,
holdouts, mutex groups, deployments and flag versions, and Agent Analytics
sessions.

## Config

| Variable                              | Required | Default |
| ------------------------------------- | -------- | ------- |
| `AMPLITUDE_API_KEY`                   | yes      | none    |
| `AMPLITUDE_SECRET_KEY`                | yes      | none    |
| `AMPLITUDE_PROJECT_ID`                | yes      | none    |
| `AMPLITUDE_REGION`                    | no       | `us`    |
| `AMPLITUDE_EXPERIMENT_MANAGEMENT_KEY` | no       | none    |
| `AMPLITUDE_START_DATE`                | no       | 1 year  |
| `AMPLITUDE_COHORT_IDS`                | no       | none    |
| `AMPLITUDE_GROUP_TYPES`               | no       | none    |

## Setup

1. In Amplitude, open **Settings > Projects**, pick the project, and copy its
   ID, API key and secret key.
2. Set `AMPLITUDE_REGION` to `eu` if the project is in the EU data center.
3. For the Experiment tables, open **Experiment > Management API**, add a key
   with access to the project, and set `AMPLITUDE_EXPERIMENT_MANAGEMENT_KEY`.
   Without it those tables fail their check, and the rest run.
4. Amplitude can't list group types, so for group properties list them in
   `AMPLITUDE_GROUP_TYPES`. Shared group properties are read without it.
5. For cohort members, list the cohort IDs from their URLs in
   `AMPLITUDE_COHORT_IDS`. This needs a paid plan.

## Data

- `events` comes from the export API, one UTC hour per request. It picks
  events by upload time and has an hour about 2 hours after it ends, so the
  connector reads an hour 3 hours after it ends. Events are keyed by `uuid`.
- Report tables read their history from the start date on the first run. Then
  each day they read the last 30 days again, and revenue LTV the last 181,
  since late events change them. `readAt` is their version.
- `daily_user_composition` has the built-in user properties the project
  tracks.
- Amplitude has no delete feed. In the list tables, a row whose `readAt` is
  older than the newest in its table was deleted. A list that didn't change
  isn't sent again, so its rows keep their `readAt`.
- `flag_versions` has every saved config of flags and experiments. Rows never
  change.
- `agent_sessions` reads the last 13 days each day. Amplitude keeps sessions
  14 or 30 days, by plan.
- Events hold the city, region and IP of the sender, and the user properties
  the project sends. Cohorts hold their owners' emails.

## Limits

- The export allows 360 requests an hour, and the Dashboard and Taxonomy APIs
  5 and 4 at once. The connector waits to stay under them.
- Lookup tables need a paid plan. On other plans that table fails its check.
  Holdouts and mutex groups are empty unless the plan has them.
- Cohort members need a paid plan. Free plans can't download cohorts. Each
  cohort read once a day uses 1 of the 500 downloads a month.
- Lookup table rows aren't synced, only the tables.

## Demo data

`pnpm demo --size 8MiB` writes made-up Amplitude data without credentials. See
the Connector Kit README for the flags and the variables it needs.

Taxonomy, annotations, a cohort, a lookup table, Experiment rows and 30 days
of reports are written once. Each group is one customer company with 2 to 5
users, about a month of their events, their cohort, and an agent session.

## Local development

```bash
cd connectors/producer-amplitude
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
