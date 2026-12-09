# Chargebee producer

Syncs one Chargebee site through API v2: customers, payment sources,
subscriptions, invoices, credit notes, transactions, orders, quotes, usages,
unbilled charges, promotional credits, gifts, disputes, payment schedules,
e-invoices, app store subscriptions, comments, the product catalog, coupons and
their codes, and the event log.

Sites on Product Catalog 2.0 (the default for new sites) fill `items`,
`item_prices`, `item_families` and the other item tables. Older sites on
Product Catalog 1.0 fill `plans` and `addons`. The other version's catalog
tables fail their check, and the rest still sync.

## Config

| Variable            | Required | Default |
| ------------------- | -------- | ------- |
| `CHARGEBEE_SITE`    | yes      | none    |
| `CHARGEBEE_API_KEY` | yes      | none    |

## Setup

1. `CHARGEBEE_SITE` is the start of your Chargebee URL: `acme` for
   `acme.chargebee.com`, or `acme-test` for the test site.
2. In Chargebee, open **Settings > Configure Chargebee > API Keys and
   Webhooks > API Keys**.
3. Click **Add API Key**, pick **Read-Only Key** and **All**, and copy it into
   `CHARGEBEE_API_KEY`. Test and live sites have their own keys.

## Data

- Most tables are read with a backfill, then every 5 minutes by `updated_at`.
  Each read starts 5 minutes early, so a slow write isn't missed. The version
  is Chargebee's `resource_version`, which changes on every update.
- Customers, subscriptions, invoices, credit notes, transactions, orders,
  quotes, payment sources and products are read with deleted records. A
  deleted record is sent with `_af_deleted` true. The catalog tables do the same
  when Chargebee marks a record `deleted`.
- `events` and `promotional_credits` never change, so they're read by the time
  they were made.
- Coupons, coupon sets and codes, plans, addons, unbilled charges, disputes,
  gifts, comments, features, currencies, business entities, differential
  prices, attached items and item entitlements have no update filter. They're
  read in full every hour, or once a day for comments, coupon codes, attached
  items and item entitlements. If nothing changed, nothing is written. A row
  whose `readAt` is older than the newest in its table was deleted.
- A deleted usage drops out of the list, so it isn't seen.
- Custom fields (`cf_*`) are in `custom_fields`. `meta_data` and event
  `content` are JSON text. Amounts are in cents.
- Customers, invoices, quotes, gifts, transactions and payment sources hold
  names, emails, phones and addresses. Cards are masked: brand, first 6 and
  last 4 digits, and expiry.

## Limits

- Test sites and the Starter plan allow 150 calls a minute. The connector
  sends 2 a second, and retries when Chargebee says to slow down.
- Quotes, usages, gifts, entitlements and other features are empty unless the
  site uses them.
- Webhooks aren't used. Polling by `updated_at` covers every table, and
  Chargebee webhooks have no signature.

## Demo data

`pnpm demo --size 8MiB` writes made-up Chargebee data without credentials. See
the Connector Kit README for the flags and the variables it needs.

A SaaS catalog with three plans, seats, metered API calls, onboarding, coupons
and features is written once. Each group is one customer with their card,
subscription, monthly invoices and payments, API usage and events, and now and
then a credit note, quote, order, credit, comment, gift, dispute or app store
subscription.

## Local development

```bash
cd connectors/producer-chargebee
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
