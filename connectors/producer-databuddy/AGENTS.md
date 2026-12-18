# Databuddy producer

- Auth: organization API key in `x-api-key`, scope `read:data`. Every website
  the key can read is synced.
- Webhooks: none.
- API version: none in the URL. `GET /v1/query/websites` and
  `POST /sql/query` on `https://api.databuddy.cc`.

## Rules

- Each event table is one `EventSpec` in `src/resources/events/specs.ts`, with
  named columns.
- SQL takes at most 50 website IDs, runs one query at a time per organization,
  stops after 20 seconds or 5 GB, and fails results over 10 MB. Long text needs
  a smaller `pageSize`.
- 64-bit integers come back as strings, so the SQL sends times as epoch ms.
- No table has a row ID, and property values can't be read. `row_id` is a
  sipHash64 of the website, time, and scalar columns. Changing `columns`
  changes every key, so it needs a new backfill.
- Reads are keyset pages by time and `row_id`, in windows of a day at most.
  `truncated` means there are more rows.
- Version is the row's time. Rows don't change, so the lookback can read them
  again.
- Deletes aren't detected. No table has `_af_deleted`.
- `errors` returns 402 `FEATURE_UNAVAILABLE` below the Hobby plan. Its columns
  match `GET /sql/schema`, but no rows were read live yet.

## New column

Find it in `GET /sql/schema`, then try it live. An unknown column gets a 400
that lists the table's columns.

## VCR

Free test organization, with traffic from the tracker loaded on `example.com`.
Location and visitor IDs were changed to dummy values. No `errors` rows, since
it's a paid feature. Requests use the test clock, so set `now` and `cutoff` to
the recording time.
