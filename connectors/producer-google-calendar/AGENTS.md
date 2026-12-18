# Google Calendar producer

- Auth: OAuth refresh token for one account. `invalid_grant` means the user has
  to connect again.
- Webhooks: none. Google's push notifications carry no data and need channel
  renewal, so we poll with sync tokens.
- API version: v3 (`API_VERSION` in `src/client/client.ts`).

## Rules

- Keep one `Fetch.changes` per table. A `Fetch.feed` parks every table when one
  fails.
- Events and instances read one page per calendar a run, so a big first read
  doesn't block the others. A `410` means read that calendar again in full.
- Google keeps a skipped date of a live series, so `events` keeps it as a
  `cancelled` row. Every other cancelled event is a delete.
- Don't use the calendar list's sync token or etags: they miss changes the
  owner makes, such as a rename. We read it in full and hash each calendar.
- Only owners can read sharing rules (Google's `accessRole` docs).
- Cancelled events can come without `updated`. Use the read time then.

## VCR

Recorded on a Gmail test account with `GOOGLE_CALENDAR_IDS=primary`, to keep
the cassette small. Replace the account's email with `tester@example.com`
afterwards, in URLs too (`%40`). VCR already redacts `htmlLink`, which encodes
the email.
