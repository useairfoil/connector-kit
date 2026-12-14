# Mixpanel producer

- Auth: service account as HTTP Basic, with the Analyst role (Consumer can't use
  `/export` or `/engage`). Project secrets
  stop working on March 3, 2027, so they aren't supported.
- Webhooks: none. Mixpanel has none for events or profiles.
- API version: only the Platform API has one, `Mixpanel-Version` in
  `PLATFORM_API_VERSION` in `src/client/client.ts`. The other APIs have none.

## Rules

- Five APIs, each with a host per region, in `hosts` in the client. The
  Query, export and lookup table APIs take `project_id` as a parameter, and
  the Query API also `workspace_id`. The client adds them.
- Limits are per project: 60 exports an hour, and 60 Query API calls a minute
  and 200 an hour. The client's rate limiters and `retryTransient` handle them.
  Don't add sleeps.
- `/export` returns JSONL with no paging and stops at `limit`. A window that
  reaches 100,000 events is split with a `where` on `event["$time"]`.
- `/engage` pages with `page` and `session_id`, and ends on a page shorter
  than `page_size`. `engageSnapshot` reads one page per fetch, so big projects
  don't sit in memory.
- Snapshot tables use `readAt` as version. All rows of one read share it, and
  an older `readAt` means deleted. No table has `_af_deleted`.
- Event key: `{time ms}:{$insert_id}:{event}`, without `distinct_id`, since
  the canonical user changes after merges.

## VCR

Record against a test project, then set its project and workspace IDs, the
service account name, and people's names and emails to dummy values with a
script. Replay with an empty env. Requests use the test clock, so set `now`,
`cutoff` and `MIXPANEL_START_DATE` to the recording time.
