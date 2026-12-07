# Deel producer

- Auth: organization token as `Authorization: Bearer`, Read-only preset. Only
  send `GET` requests.
- Webhooks: none. Polling covers changes.
- API version: `x-version` is set per endpoint. Without it Deel serves the
  oldest version. `defaultVersion` in `src/client/client.ts` is the newest
  stable one for most endpoints. `GET /payments` has its own. Skip versions
  marked beta.

## Rules

- 5 requests a second per organization, shared with the customer's other
  integrations, and no rate limit headers. The client's rate limiter runs at 4
  and `retryTransient` handles 429. Don't add sleeps.
- Paging differs per endpoint: `limit`/`offset`, or a cursor in `cursor`,
  `after_cursor` or `next`, with the size in `limit` or `page_size`. Payroll
  groups return the next cursor in `pagination.nextCursor`. Check the spec for
  each new list.
- Some lists need a filter: ATS reasons need a group and organization tasks
  default to pending, so both are read once per value.
- Read patterns live in `src/resources/shared.ts`: `snapshot` for full lists,
  `window` for lists with no update time whose status changes, `incremental`
  for lists with an update filter, and `perParentRows` for one call per parent.
  A per-parent check reads only the first parent.
- A 404 under a parent is `listIfFound`, which gives no rows. The parent was
  removed since we listed it.
- Snapshot tables send every row with one `readAt` when the list changes.
  Deletes follow from an older `readAt`. No table has `_af_deleted`.
- Schemas came from the OpenAPI spec. Fields the spec marks required but that
  live data leaves out or nulls must become `Optional`. Unpaid invoices have no
  `paid_at`.
- Don't store bank details, social security numbers, tax IDs, passport numbers
  or national IDs. Drop them from the schema, so decoding leaves them out.

## Not checked live yet

No sandbox token yet, so every table is built from the spec only. Check these
first: date filter formats, the cursor field of each list, `data.rows` on
payments and refunds, and which required fields come back empty. Also check
the IDs in per-person paths (`people.id` for time off, the contract's
`worker.id` for payslips, `people.worker_id` for custom fields), and that
milestones and tasks exist only on their own contract types.

Newer tables to check: `GET /ats/offers` has no page params, so only one page
is read. Payroll groups send `limit` and `cursor` as plain params, and hold
only the current year's calendars. Refund breakdowns use the refund
statement's `id` in the path. ATS feedback asks for `FORM_RESPONSES`, with
sensitive answers. `GET /eor/contracts/{id}/details` returns the object with no
`data` around it, and needs permission to see pay. EOR offboarding gives 404
when there is no request. Interview plan stages are read with no paging.

## VCR

Record against a Deel sandbox. After recording, replace names, emails,
addresses and phone numbers with dummy values, then replay with no `.env`.
Requests use the test clock, so set `now` and `cutoff` to the recording time.
