# SurveyMonkey producer

- Auth: a private app's access token, as a bearer token. Only send `GET`
  requests. Set View scopes to Optional, never Required.
- Hosts: `api.surveymonkey.com`, `api.eu.surveymonkey.com` and
  `api.surveymonkey.ca`, all `/v3`.
- Webhooks: none. They need object IDs per subscription and send only IDs.
- The schemas come from the API docs at
  developer.surveymonkey.com/api/v3 and real responses.

## Rules

- Lists return `{ data, links }`. `links.next` is missing on the last page.
  Most lists take `per_page` up to 1000. Bulk responses and webhooks take 100.
- 500 calls a day is the main limit. Don't add calls per survey or per row
  on the hourly path. Read lists once and share them through `context.ts`.
- Survey `date_modified` and `response_count` move about 10 minutes after a
  response, and survey times are whole minutes in UTC without an offset.
- Response filters (`start_modified_at`) take UTC without an offset.
- An edited response may not move the survey's `date_modified`, so the feed
  reads every survey once a day. That read also catches a survey edited in
  the same hour it got responses, whose details the hourly read skips.
- Basic plans read only 25 responses per survey (error 1005). Team and
  Enterprise endpoints return 403 (error 1015) on other plans.
- Menu matrix columns hold their own choices. Their option key has the
  column ID between the question and choice IDs. Not seen in real data yet.

## VCR

Recorded on a Basic test account. The test scrubs owner names, emails, IPs,
`edit_url` and cookies. See the comment at the top of `test/api.vcr.test.ts`.
