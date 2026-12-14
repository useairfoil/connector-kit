# Mixpanel producer

Syncs one Mixpanel project: raw events, user and group profiles, saved cohorts
and their members, annotations, Lexicon definitions and tags, feature flags,
experiments, lookup tables and warehouse imports.

## Config

| Variable                            | Required | Default |
| ----------------------------------- | -------- | ------- |
| `MIXPANEL_SERVICE_ACCOUNT_USERNAME` | yes      | none    |
| `MIXPANEL_SERVICE_ACCOUNT_SECRET`   | yes      | none    |
| `MIXPANEL_PROJECT_ID`               | yes      | none    |
| `MIXPANEL_WORKSPACE_ID`             | yes      | none    |
| `MIXPANEL_REGION`                   | no       | `us`    |
| `MIXPANEL_START_DATE`               | no       | 2 years |
| `MIXPANEL_LOOKBACK_DAYS`            | no       | `5`     |
| `MIXPANEL_GROUP_IDS`                | no       | none    |

## Setup

1. In Mixpanel, open **Organization settings > Service accounts** and add one
   with the **Analyst** role on the project. Consumer can't export events or
   profiles. Analyst can also edit reports and annotations; the connector only
   reads.
2. Copy the username and secret. Mixpanel shows the secret only once.
3. The project ID is in **Project settings**. The workspace ID is the number
   after `/view/` in the project's URL.
4. Set `MIXPANEL_REGION` to `eu` or `in` if the project uses that data
   residency.
5. For group profiles, list the group keys' IDs from **Project settings >
   Group keys** in `MIXPANEL_GROUP_IDS`.

Cohorts and cohort members need a paid plan: the Free plan answers 402.
Warehouse imports need more than Analyst. A table that can't be read fails
alone.

If the project classifies data, give the service account access to classified
data, or those properties are left out.

## Data

- `events` comes from the raw export, a UTC day per request. Each hour it
  reads again from the start of the last run's day. Once a day it reads the
  last `MIXPANEL_LOOKBACK_DAYS` days again, since SDKs can send events up to 5
  days late. Events imported later for older days are missed until a new
  backfill.
- An event's key is its time, `$insert_id` and name, which is how Mixpanel
  finds duplicates. Its version is when Mixpanel ingested it.
- `distinct_id` is the canonical user at read time. It can change after users
  are merged, and older events keep the one from their last read.
- Projects made before 2023 store event times in the project timezone. They
  are stored as Mixpanel gives them.
- Every event and profile property is in `properties`. Values that aren't text
  are JSON. Common ones also have their own column.
- Profiles and cohort members are read in full once a day. Cohorts,
  annotations, flags and experiments every hour. Lexicon, lookup tables and
  warehouse imports once a day.
- Mixpanel has no delete feed. In every table except `events`, a row whose
  `readAt` is older than the newest in its table was deleted. A daily read of
  profiles or cohort members can take hours, so this holds once it finishes.
  Deleted events can't be found, so they stay.
- Profiles hold emails, names and whatever the project sends. Events hold the
  city and region from the sender's IP.
- Lookup tables have only their names. The API can't read their rows.

## Limits

- The export allows 60 requests an hour, and the Query API 60 a minute and 200
  an hour, per project. The connector stays within them.
- Profiles come 1,000 a page, so a project with 1M profiles takes about 5
  hours to read each day.
- One export request returns at most 100,000 events. A busier window is split
  in half until it fits.
- Funnel, Insights and Retention results aren't synced. Mixpanel asks new
  users not to use the Funnels Query API, and reports can be built from
  `events`.

## Demo data

`pnpm demo --size 8MiB` writes made-up Mixpanel data without credentials. See
the Connector Kit README for the flags and the variables it needs.

Cohorts, annotations, Lexicon definitions, a feature flag, an experiment, a
lookup table and a warehouse import are written once. Each group is one
customer company with 2 to 5 users, their profiles, about a month of their
events, and their cohorts.

## Local development

```bash
cd connectors/producer-mixpanel
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
