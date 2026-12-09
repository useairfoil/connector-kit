# Chargebee producer

- Auth: API key as the basic auth user, with an empty password. Use a
  read-only key. Only send `GET` requests.
- Webhooks: none. Chargebee webhooks have no signature and can come out of
  order. Every table can be polled.
- API version: v2, the base path `/api/v2`. Product Catalog 2.0 and 1.0 both
  use it. The schemas come from the official OpenAPI spec
  (github.com/chargebee/openapi), PC 2.0 plus the PC 1.0 fields.

## Rules

- Lists return `{ list: [{ <key>: record }], next_offset }`. Paging is
  `limit` (max 100) and `offset`. The client decodes each `<key>` record.
- Custom fields come at the top level as `cf_*`. The client gathers them into
  `custom_fields` before decoding.
- Time filters take Unix seconds: `updated_at[after]`, `[before]`. Changes
  start 5 minutes before the cursor, as Chargebee's sync guide says.
- `resource_version` is the version (ms). It changes on every update.
  Records not changed since 2016-09-28 have no `resource_version` or
  `updated_at`. They get that date as the version, and backfill reads with
  no time filter so they aren't skipped.
- An invoice's `updated_at` doesn't move when only `next_retry_at`,
  `dunning_status` or `has_advance_charges` change, so those can be stale
  until the next real update.
- `deleted` is read into `_af_deleted` with `fromApi`. A deleted item's ID can be
  used again, so `_af_deleted` is sent as `false` too.
- Only send `include_deleted` where the spec lists it.
- Coupons are read in full: a coupon with nothing linked is removed when
  deleted, and its `redemptions` can change without a new `updated_at`.
- With Enterprise-scale Invoicing (private beta), invoices list only part of
  their lines and set `line_items_next_offset`. We don't read the rest yet.
- Usages have no delete flag. A deleted usage isn't seen.
- Test sites allow 150 calls a minute. The client sends 2 a second.

## VCR

Not recorded yet. See the comment at the top of `test/api.vcr.test.ts`.
