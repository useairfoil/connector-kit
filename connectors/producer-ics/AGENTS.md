# iCalendar producer

- Auth: none. The feed URL is the credential, since private URLs hold a
  token. Never log it or put it in a table or an error. Use the calendar `id`
  and `host` instead.
- Webhooks: none.
- API version: none. Feeds are RFC 5545 files, parsed with ical.js.

## Rules

- Version is `readAt`, the download time. DTSTAMP changes on every download,
  and LAST-MODIFIED and SEQUENCE are optional, so none of them can order rows.
- No `_af_deleted`. An event left the feed when its `readAt` is older than its
  calendar's `readAt`. Feeds can drop old events without deleting them.
- An unchanged calendar sends nothing, using an in-memory hash of its rows.
  Don't hash the raw file (DTSTAMP changes) or rely on ETag (Google sends
  none).
- A failed download fails the whole run. Don't skip a bad URL.
- `parse.ts` builds the rows itself. There is no second Schema decode.

## VCR

Google's public US holidays feed. It needs no credentials, so its URL stays
in the cassette. A private feed needs a test calendar, and its cassette must
redact the URL path and the attendees.
