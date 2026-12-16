# Xero producer

Syncs one Xero organisation: invoices, bills, contacts, payments, credit
notes, overpayments, prepayments, bank transactions and transfers, batch
payments, manual journals, purchase orders, quotes, repeating invoices,
linked transactions, the chart of accounts and other settings, budgets, the
history and attachments of each record, monthly reports, aged reports,
published tax reports, the US 1099 report, fixed assets, projects, files, and
payroll for the UK, Australia and New Zealand.

## Config

| Variable             | Required | Default |
| -------------------- | -------- | ------- |
| `XERO_CLIENT_ID`     | yes      | none    |
| `XERO_CLIENT_SECRET` | yes      | none    |
| `XERO_PAYROLL`       | no       | `false` |
| `XERO_WEBHOOK_KEY`   | no       | none    |

## Setup

1. Sign in to [My Apps](https://developer.xero.com/app/manage) as an admin of
   the organisation and click **New app**.
2. Pick **Just my organisation** and **Workflow automation, data syncs or AI
   tools**, then pick the organisation.
3. Add these read scopes:
   - `accounting.invoices.read`, `accounting.payments.read`,
     `accounting.banktransactions.read`, `accounting.manualjournals.read`,
     `accounting.contacts.read`, `accounting.settings.read`,
     `accounting.budgets.read`, `accounting.attachments.read`
   - `accounting.reports.profitandloss.read`,
     `accounting.reports.balancesheet.read`,
     `accounting.reports.trialbalance.read`,
     `accounting.reports.banksummary.read`,
     `accounting.reports.budgetsummary.read`,
     `accounting.reports.executivesummary.read`,
     `accounting.reports.aged.read`, `accounting.reports.taxreports.read`,
     `accounting.reports.tenninetynine.read`
   - `assets.read`, `projects.read`, `files.read`
4. Copy the client ID and secret into `XERO_CLIENT_ID` and
   `XERO_CLIENT_SECRET`.

For payroll, also add `payroll.employees.read`, `payroll.payruns.read`,
`payroll.payslip.read`, `payroll.timesheets.read` and `payroll.settings.read`,
and set `XERO_PAYROLL=true`. Payroll scopes need a payroll admin. The app's
scopes and `XERO_PAYROLL` must match, or Xero refuses to log in.

The app uses client credentials, which need a paid app plan from Xero. A table
whose API the organisation doesn't have fails its check, and the rest still
sync. The connector only reads.

## Webhooks

Optional. Set `XERO_WEBHOOK_KEY` to the key from the app's **Webhooks** page,
and point the webhook at `/webhook`. Contacts, invoices, credit notes,
payments, overpayments and prepayments then update within seconds. Polling
keeps running, so a missed event shows up on the next read.

## Data

- Most accounting lists are read with `If-Modified-Since` every 30 minutes,
  and in full on the first read of each UTC day. Some edits, like contact
  balances, don't change `UpdatedDateUTC`.
- Lists without a modified filter are read in full on a schedule: hourly,
  daily or weekly, depending on the table. If nothing changed, nothing is
  written. In these tables, a row whose `readAt` is older than the newest in
  its table was deleted.
- The version of every row is `readAt`, the time the connector read it.
- Records Xero marks `DELETED` get `_af_deleted: true`. Contacts erased for
  GDPR come as delete rows with only their key.
- `history` reads the history of records that changed. The backfill goes back
  90 days. `attachments` lists the attachments of records that have them,
  without the file content.
- `report_cells` has the profit and loss, balance sheet, trial balance, bank
  summary, budget summary and executive summary for each of the last 24
  months, one row per cell. It is read again daily for the last 13 months.
- Payroll has one set of tables per region: `payroll_uk_*`, `payroll_au_*`
  and `payroll_nz_*`. An organisation has one region, so the other regions'
  tables fail their check. UK and NZ lists have no
  modified filter: org-wide tables are read daily, per-employee tables weekly.
  Payslip and timesheet lines are JSON text.
- Employee bank accounts and tax file, NI and IRD numbers aren't synced.
  Names, contact details, dates of birth, pay and leave are.
- Dates without a time, like invoice dates, are midnight UTC.

## Limits

- Xero allows 60 calls a minute, 5 at once, and 5,000 a day per
  organisation (1,000 on free plans). The connector stays under the minute
  limit and waits when Xero says to.
- History and per-employee payroll tables cost a call per record, so a large
  organisation can use a good part of the daily limit on its first read.

## Demo data

`pnpm demo --size 8MiB` writes made-up Xero data without credentials. See the
Connector Kit README for the flags and the variables it needs.

The demo is one UK design studio. Its settings, contacts, items, documents,
a year of reports, assets, projects, files and a year of UK payroll are
written once. Each group is one sales invoice or bill on one day, going back,
with its payment, history and, for bills, the receipt. AU and NZ
payroll and the 1099 report stay empty, as for a real UK organisation.

## Local development

```bash
cd connectors/producer-xero
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
