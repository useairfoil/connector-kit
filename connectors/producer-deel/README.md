# Deel producer

Syncs one Deel organization: its legal entities, teams, departments, managers,
roles, working locations and admin tasks; contracts and people with onboarding
and offboarding; time off, policies, who each policy covers, and balances;
timesheets and shifts; invoices, payments, refunds and invoice adjustments;
per-contract amendments, adjustments, milestones, tasks, off-cycle payments and
pay cycles; EOR contract details, with employer costs, and offboarding; Global
Payroll groups, cycles, reports, payslips and gross-to-net; hiring (jobs,
interview stages, candidates, applications, interviews, feedback and offers)
and Deel Talent job requests; immigration cases; equity; IT assets, orders and
policies; contract settings; and Deel's lookups.

## Config

| Variable             | Required | Default                         |
| -------------------- | -------- | ------------------------------- |
| `DEEL_API_TOKEN`     | yes      | none                            |
| `DEEL_API_BASE_URL`  | no       | `https://api.letsdeel.com/rest` |
| `DEEL_LOOKBACK_DAYS` | no       | `90`                            |

## Setup

1. In Deel, open **Settings > Developer > Tokens** and create an organization
   token with the **Read-only** preset.
2. Copy it into `DEEL_API_TOKEN`. Deel shows it only once.
3. Tokens expire after 90 days by default. When it expires, every table fails
   until you add a new one.

A token can leave out scopes, groups, personal data or pay amounts. A table
whose scope or Deel product is missing fails its check, and the other tables
keep running.

For a sandbox, use `DEEL_API_BASE_URL=https://api-staging.letsdeel.com/rest`.

## Data

- `time_offs`, `ats_jobs`, `ats_applications`, `ats_candidates`,
  `ats_interviews` and `ats_feedback` are read with a backfill, then every 5
  minutes from their update time. Each read starts 5 minutes early, so a slow
  write isn't missed. Deleted time off comes back with status `DELETED`.
- `timesheets`, `time_tracking_shifts`, `invoices`, `payments`,
  `refund_statements` and `invoice_adjustments` have no update time, but their
  status changes later. They are read with a backfill, then the last
  `DEEL_LOOKBACK_DAYS` days are read again every hour. `readTime` is their
  version. Shifts are filtered by the day worked.
- The other tables are read in full: lists every hour, and tables read once per
  contract, person, legal entity, payment, refund, immigration case, time-off
  policy or job every day. If nothing changed, nothing is written. A row whose
  `readAt` is older than the newest in its table was deleted.
- Some child tables have a `key` that joins the parent's ID with the row's.
  Custom field values carry the field's ID, which repeats for every contract or
  person. Payment breakdowns and gross-to-net lines have no ID of their own.
  Refund breakdown line IDs may repeat across refunds, and interview plan
  stages across jobs that share a plan. Time-off policy assignments join the
  policy and the worker.
- Each endpoint is called with its newest stable `x-version`.
- Custom field values and other values with no fixed shape are JSON text.
- Contracts, people, payslips, ATS, immigration, equity and IT tables hold
  names, emails, addresses, dates of birth and pay. `ats_feedback` holds
  interview scorecard answers, the ones Deel marks sensitive too.
  `eor_contract_details` holds pay and employer costs. `ats_offers` holds the
  offer email. Bank details, social security numbers, tax IDs, passport numbers
  and national IDs are not stored. Nor are download links, since they expire.

## Limits

- Deel allows 5 requests a second per organization, shared with every other
  token and integration. The connector uses 4, and waits and retries on 429.
- A table read once per contract makes one call per contract. With 1,000
  contracts, the eleven such tables take up to about 45 minutes a day.
- Webhooks aren't used. Changes come from polling.

## Demo data

`pnpm demo --size 8MiB` writes made-up Deel data without credentials. See the
Connector Kit README for the flags and the variables it needs.

The organization, its legal entities, teams, settings, policies, payroll cycles,
jobs and Deel's lookups are written once. Each group is one worker: a
contractor, an EOR employee or a Global Payroll employee, with their contract,
profile, time off, invoices and payments or payslips. Some came through the
applicant tracking system with interviews and an offer, some have equity and a
laptop, Global Payroll staff log shifts, and some EOR staff have a visa case.

## Local development

```bash
cd connectors/producer-deel
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
