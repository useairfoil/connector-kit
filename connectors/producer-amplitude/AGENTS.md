# Amplitude producer

- Auth: project API key and secret key as HTTP Basic. Experiment uses a
  management key as a Bearer token.
- Webhooks: none for this data.
- API version: none. The version is in each path, such as `/api/2/export`.

## Rules

- Four APIs, each with a US and an EU host, in `hosts` in the client.
- The export returns a ZIP of gzipped JSON lines, or `404` for an hour with no
  data. VCR keeps bodies as text, so `client.test.ts` decodes a real export.
- Limits: 4 analytics calls at once, 60 a minute, and 300 exports an hour.
  The client waits for them, and `retryTransient` handles `429`. Don't add
  sleeps.
- Experiment keys can see many projects. The resources filter by
  `AMPLITUDE_PROJECT_ID`.
- Composition fails for a user property the project never tracked, so it
  reads only the built-in ones that Taxonomy lists.
- The cohort file format isn't documented, and Free plans can't download
  one. The parser in `cohort-members.ts` hasn't read a real file yet.
- Snapshot tables use `readAt` as version, and an older `readAt` means
  deleted. No table has `_af_deleted`.

## VCR

Record against a test project, then set the project ID and people's emails to
dummy values with a script. Replay with an empty env. Requests use the test
clock, so set `now`, `cutoff` and `AMPLITUDE_START_DATE` to the recording
time, before the test events' hour is ready.
