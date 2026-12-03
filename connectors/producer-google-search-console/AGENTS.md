# Google Search Console producer

- Auth: service account JSON key, signed as RS256 JWT, scope
  `webmasters.readonly`. One property.
- Webhooks: none.
- API version: `webmasters/v3` in the URL. URL Inspection is on
  `searchconsole.googleapis.com/v1`.

## Rules

- One request is one Pacific time day and one search type, with
  `dataState: "final"`. Never ask for `date`, so `searchAppearance` can stay
  alone, as the API needs.
- Pages are 25,000 rows. A shorter page is the last. Max 50,000 rows a day per
  type.
- `byPage` is only exact without `query`. Without `page` or `query`, the API
  aggregates by property.
- The API rejects `query` for discover, googleNews and webMultimodal, and
  `device` for discover. The docs don't list all of it.
- `position` is missing with no impressions, and on Discover rows.
- Clicks and impressions are JSON numbers, stored as `long`. Sitemap counts are
  int64 strings.
- Version is fetch time. Rows have no update time.
- Quota errors are 429, or 403 with `quotaExceeded` or `rateLimitExceeded`. Not
  seen live yet. Google says wait 15 min.
- A row or sitemap missing in a later read isn't deleted.
- URL Inspection takes one URL a call, 2,000 a day per site. URLs come from the
  pages report, sorted so offsets stay stable.

## New report

Try new dimensions and filters live, since the docs miss some limits. Branded
queries and hourly data have extra ones.

## VCR

Real site, changed to `sc-domain:example.com` with dummy URLs and queries. Use
a test property next time. The JWT is signed with the test clock, so set it to
the recording time.
