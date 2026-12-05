# Cal.com producer

- Auth: API key as `Authorization: Bearer`. Keys have no scopes, so only send
  `GET` requests.
- Webhooks: none. `afterUpdatedAt` polling covers changes. The `webhooks` table
  lists the user's webhooks, without `secret` or header values.
- API version: `cal-api-version` is set per endpoint, in `apiVersion` in
  `src/resources/shared.ts`. An endpoint without one in the docs gets no header.

## Rules

- `CALCOM_SCOPE=organization` reads under `/v2/organizations/{orgId}`. The org
  ID comes from `/v2/me` and is cached.
- Paging differs per endpoint: `limit`/`cursor` (bookings, events, contacts,
  guests), `take`/`skip` until a short page, or none. Check the docs for each
  new list.
- 120 requests a minute per key. The client's rate limiter and
  `retryTransient` handle it. Don't add sleeps.
- A 403 on a list the user can't read is `listIfAllowed`, which skips it. Use
  it only where Cal.com gives 403 for a normal role, such as team memberships.
- Snapshot tables send every row with one `readAt` when the list changes.
  Deletes follow from an older `readAt`. No table has `_af_deleted`.
- Fields the API returns as `null` or leaves out are `Optional`. Live data has
  shown `description: null` on bookings and `destinationCalendar: {}` with no
  calendar connected.
- Cal Events make bookings too. They show up in `/v2/bookings` with
  `eventUuid`.
- A Cal Video booking's `location` ends in `/video/<booking uid>`. The sessions
  endpoint allows 60 requests a minute, set with `perMinute`.
- Cursor paging on `/v2/bookings` fixes the sort from `status`, so changes read
  every page and don't rely on the order.
- The spec says webhook `id` is a number. Live data and the source say it's a
  UUID string.

## VCR

Free test user with no organization, so organization tables fail their check
in the cassette. No calendar is connected and no Cal Video meeting happened,
so references, sessions and recordings are empty. The webhook is inactive and
its `secret` is redacted. Booking guests and contacts used plus addresses on the test
account's own email, since Cal.com emails every attendee. After recording,
replace the account's email, username and name with dummy values. Requests
use the test clock, so set `now` and `cutoff` to the recording time.
