# Mailchimp producer

- Auth: API key as `Authorization: Bearer`. The key's suffix (`-us7`) is the
  data center in the base URL. Keys have no scopes, so only send `GET`
  requests.
- Webhooks: none. Mailchimp's webhooks cover only audience events and send
  partial rows. Polling covers changes.
- API version: Marketing API 3.0, the only version. It has no version header.

## Rules

- Paging is `count` (max 1000) and `offset`, until a short page. The client
  excludes `_links` from every list. `fields` and `exclude_fields` can't be
  sent together, so a call with `fields` must leave `_links` out itself.
- 10 requests at once per user. The client allows 5 and uses
  `retryTransient`. Mailchimp ends a call at 120 seconds.
- Mailchimp sends `""` for empty timestamps. Use `Timestamp` from
  `src/schemas/shared.ts`, which reads it as `null`.
- `list_members` changes use `since_last_changed`. The backfill sorts by
  `timestamp_opt` so pages don't move while new contacts join.
- Report tables read one campaign per backfill page, then campaigns sent in
  the last `lookbackDays`. An older `readAt` there doesn't mean deleted.
- Snapshot tables send every row with one `readAt` when the list changes.
  Deletes follow from an older `readAt`. No table has `_af_deleted`.
- A product lists at most 50 variants. Products with 50 read the variants
  endpoint.
- `share_report` on campaign reports holds a password, so it's left out.
  Webhook URLs keep only the origin and path.
- The eepurl referrers report isn't a list. It's left out.

## VCR

Free test account with one audience, 3 contacts on plus addresses of the
account's own email, and a test store. Mailchimp's abuse check paused the test
campaign before it sent, so the report tables are empty in the cassette and
weren't checked against live rows. Classic automations need a paid plan.
After recording, replace the account's email (and the member IDs, which are
MD5s of emails), name, address and IP with dummy values in one pass, so URLs
and bodies still match. Requests use the test clock, so set `now`, `cutoff`
and `since` to the recording time.
