# Rippling producer

- Auth: customer API token as `Authorization: Bearer`, with read scopes. Only
  send `GET` requests.
- Webhooks: none. They are for App Shop partners only, unsigned, and send only
  an ID. Polling covers changes.
- API version: `Rippling-Api-Version` is `apiVersion` in
  `src/client/client.ts`, the newest version every company can call. Newer
  versions in controlled rollout don't count.

## Rules

- 600 calls per 10 seconds per token and path. The client's rate limiter runs
  at 40 a second for all paths, and `retryTransient` handles 429 with
  `Retry-After`. Don't add sleeps.
- Lists page with `limit` (up to 100) and `cursor`. Follow `next_link` as
  given. The client adds back our params it leaves out.
- Read patterns live in `src/resources/shared.ts`: `snapshot` for full lists,
  `sorted` for lists that sort by `updated_at`, and `perParentRows` for one
  call per parent. Most lists can sort by `updated_at` but few can filter on
  it, so `sorted` reads newest first and stops at the first older row.
- Snapshot tables send every row with one `readAt` when the list changes.
  Deletes follow from an older `readAt`. No table has `_af_deleted`.
- Schemas came from Rippling's SDK types and API reference. Fields are
  `Optional` because the API nulls what the token can't see, and lists them
  in `__meta`. Only `created_at` and `updated_at` are dates. Other times stay
  text.
- Amounts use `Money`, whose value is decimal text. Numbers use `Num`, since
  the SDK examples show some as text.
- Don't store SSN, SIN or IRD numbers (worker `country_fields`), or file
  links, which expire. Leave them out of the schema, so decoding drops them.
- Expandable fields, such as `parent` or `department`, are left out. Store
  the `_id` field. Workers send `expand=custom_fields`.

## Not checked live yet

No Rippling company with API access yet, so every table is built from the
docs and SDK types. Check these first: whether `expand=custom_fields` needs
the `workers.custom-fields` scope (if so, a token without it fails the whole
`workers` table), that each list answers on `2024-08-01`, that
`order_by=updated_at desc` pages stay in order, that a null `updated_at` (read
as `created_at`) means the record never changed, that leave balances get a new
`updated_at` when they accrue, the shape of `legal-entities` and
`company-legal-entities`, and custom object record fields.

## VCR

Record against a test company. After recording, replace names, emails,
addresses and phone numbers with dummy values, then replay with no `.env`.
Requests use the test clock, so set `now` and `cutoff` to the recording time.
