# Rippling producer

Syncs one Rippling company: its legal entities, departments, teams, titles,
levels, work locations, job codes and supergroups; workers, users and pay;
headcount, job requisitions, candidates and applications; leave, time cards,
time entries, shifts and schedules; devices, app accounts and the activity
log; bills, card transactions and reimbursements; and custom objects with
their records.

## Config

| Variable             | Required | Default |
| -------------------- | -------- | ------- |
| `RIPPLING_API_TOKEN` | yes      | none    |

## Setup

1. The company needs Rippling's API add-on. Without it, Rippling won't make
   tokens. Ask the Rippling account manager.
2. Sign in as an admin who will stay at the company. Rippling revokes a token
   when its owner leaves, or when it goes unused for 30 days.
3. Open **Developer > API credentials > New API token**. Pick API version
   `2024-08-01`, and tick the `.read` scopes for the products you use. Leave
   out `workers.sensitive.personal.read`.
4. Copy the token into `RIPPLING_API_TOKEN`. Rippling shows it only once.

The token reads only what its scopes and its owner's permission profile allow.
Fields it can't see come back empty. A table whose scope or product is missing
fails its check, and the other tables keep running.

## Data

- `workers`, `users`, `compensations`, compensation band details, leave
  requests, balances and accruals, time cards and entries, shifts, devices,
  device orders, app accounts, the activity log, job requisitions, candidates,
  applications, bills, card transactions and reimbursements are read with a
  backfill, then for changes every 5 minutes. `updated_at` is the version.
- The other tables are read in full: lists every hour, and change logs,
  supergroup members and custom object fields once a day for each parent. If
  nothing changed, nothing is written. A row whose `readAt` is older than the
  newest in its table was deleted. Custom object records are read every hour.
- Tables read per parent have a `key` that joins the parent's ID and the
  row's.
- Custom object records keep the company's own fields in `values`, by API
  name, as JSON. Worker custom fields and other values with no fixed shape
  are JSON text.
- Amounts are decimal text. Other numbers are doubles.
- Workers and users hold names, emails, phones, addresses, date of birth,
  gender, race, ethnicity and pay, when the token can see them. Social
  security, SIN and IRD numbers are not stored. Nor are file links on bills
  and expenses, since they expire.
- Deleted time entries can't be seen in the list, so they stay in the table.

## Limits

- Rippling allows 600 calls per 10 seconds for each token and path.
- Rippling keeps 90 days of activity log, so the backfill starts there. Only
  full admins and Activity Log admins see the whole company's events.
- Webhooks are only for Rippling App Shop partners, so changes come from
  polling.

## Demo data

`pnpm demo --size 8MiB` writes made-up Rippling data without credentials. See
the Connector Kit README for the flags and the variables it needs.

The company, its legal entities, departments, job codes, policies, schedules,
spend categories and a custom object are written once. Each group is one
worker: their user, pay, job assignment, leave, hiring record and headcount
position. Hourly workers have time cards, time entries and shifts. Others have
a laptop, and some have card spend and reimbursements.

## Local development

```bash
cd connectors/producer-rippling
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
