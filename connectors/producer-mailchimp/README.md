# Mailchimp producer

Syncs a Mailchimp account through the Marketing API 3.0: audiences and their
contacts, merge fields, groups, segments and segment members, signup forms,
webhooks, growth and daily activity, campaigns, folders, feedback and reports
(email activity, recipients, unsubscribes, links, domains, locations and
product sales), classic automations, templates, files, landing pages, surveys,
SMS campaigns, verified domains, and e-commerce stores with their customers,
products, orders, carts and promo codes.

## Config

| Variable                  | Required | Default |
| ------------------------- | -------- | ------- |
| `MAILCHIMP_API_KEY`       | yes      | none    |
| `MAILCHIMP_LOOKBACK_DAYS` | no       | `30`    |

## Setup

1. In Mailchimp, open your profile, then **Extras > API keys**.
2. Click **Create A Key**, give it a name, and copy it into
   `MAILCHIMP_API_KEY`. Mailchimp shows it only once.

The key ends in your data center, such as `-us7`. The connector reads it from
there. A key has full access to the account. The connector only sends `GET`
requests. Keys expire after a year, and then every table fails until you add a
new one.

## Data

- `list_members` is read with a backfill, then every 5 minutes from
  `last_changed`. Each read starts 5 minutes early, so a slow write isn't
  missed.
- `campaign_email_activity` has one row per open, click or bounce. It's read
  with a backfill, then every hour for campaigns sent in the last
  `MAILCHIMP_LOOKBACK_DAYS` days.
- The other report tables (`campaign_recipients`, `campaign_unsubscribes`,
  `campaign_links`, `campaign_domain_performance`, `campaign_locations`,
  `campaign_product_activity`) are read for every sent campaign in the
  backfill. After that they are read again once a day for campaigns sent in
  the last `MAILCHIMP_LOOKBACK_DAYS` days. Older campaigns keep their last
  rows.
- The other tables are read in full every hour, or once a day for the larger
  ones (segment members, list stats, abuse reports, feedback, automation
  queues, survey answers, and store data past the store itself). If nothing
  changed, nothing is written.
- Mailchimp has no delete feed. In those tables, a row whose `readAt` is older
  than the newest in its table was deleted. This doesn't hold for report
  tables, where only recent campaigns are read again. A contact who is
  archived keeps their last row, and a permanent delete isn't seen.
- Contacts, recipients, unsubscribes, activity, abuse reports, customers,
  orders and survey answers hold names, emails, IP addresses and addresses.
- Webhook URLs keep only the origin and path, since a query can hold a secret.
- Settings that differ per type, such as automation triggers or store
  settings, are JSON text.

## Limits

- Mailchimp allows 10 requests at once per user. The connector sends up to 5,
  and retries when Mailchimp says to slow down.
- Classic automations need a paid plan. On a free plan their tables are empty.
- Surveys and SMS campaigns are empty unless the account uses them.
- Webhooks aren't used. Mailchimp's webhooks only cover audience events and
  send partial rows, so polling covers changes.

## Demo data

`pnpm demo --size 8MiB` writes made-up Mailchimp data without credentials. See
the Connector Kit README for the flags and the variables it needs.

Two audiences, their fields, groups and segments, a coffee store catalog, a
welcome automation and a survey are written once. Each group is one sent
campaign, every three days going back, with the contacts who joined since the
last one, and their sends, opens, clicks, unsubscribes and orders.

## Local development

```bash
cd connectors/producer-mailchimp
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
