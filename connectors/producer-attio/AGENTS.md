# Attio producer

- Auth: workspace access token as `Authorization: Bearer`, with read scopes.
- API: REST v2 at `https://api.attio.com/v2`. It has no dated versions. Meetings,
  call recordings and activities are beta. Leave alpha endpoints out.
- Webhooks: none. Every table is a snapshot read on a timer.

## Rules

- Records have no update time, so every table uses `snapshot` in
  `src/resources/shared.ts`: `readAt` is the version, and an unchanged list
  sends nothing. Deletes follow from an older `readAt`.
- Paging differs per endpoint: `query` (POST with `limit`/`offset`, records and
  entries), `offset` (GET, notes, tasks, threads, attributes) and `cursor`
  (meetings, recordings, views, activities). Check the docs for each new list.
- Reads go at 25 a second. List notes allows 10 a second, so it sets
  `perSecond: 8`. The client's rate limiter and `retryTransient` handle 429.
  Don't add sleeps.
- Checks read one page (`max: 1`), or under the first parent only.
- `GET /threads` needs a record or an entry, and a record's threads leave out
  its entries' threads. So comments read both, once a day.
- A thread lists up to 80 comments. Longer ones page with `GET /threads/{id}`,
  which puts comments in `data.comments`.
- The call recording list has no transcript. Each recording is read again.
- A turned-off standard object (deals, users, workspaces) gives 400
  `standard_object_disabled`. Only its table fails.
- Keep `values` as a map of JSON text. Attribute types and custom attributes
  vary per workspace.

## VCR

Throwaway trial workspace, filled with test data through the API (people,
deals, a custom object, a list, notes, tasks, comments on a record and an
entry, meetings, a recording, a phone call, a webhook and a view). After
recording, replace the member's name and email and the workspace slug with
dummy values. The test uses the live clock, since the rate limiter waits in
real time.
