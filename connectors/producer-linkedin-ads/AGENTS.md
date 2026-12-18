# LinkedIn Ads producer

- Auth: 3-legged OAuth refresh token, `r_ads` and `r_ads_reporting`. Leads need
  `r_marketing_leadgen_automation`, posts `r_organization_social`.
- Webhooks: none we use. LinkedIn only has lead notifications.
- API version: `API_VERSION`, sent as `Linkedin-Version`. Each version lives
  about a year. Read the Marketing API changelog before a bump.

## Rules

- Rest.li queries keep `(`, `)`, `,` and `:` raw, and encode the values inside,
  such as URNs. Build them as `Query` pairs, not `UrlParams`.
- Search finders page with `pageToken`. The others page with `start` and
  `count`. Creatives also need the `X-RestLi-Method: FINDER` header.
- Lists hide some statuses unless asked, so finders list them all.
- Reports: at most 20 fields per request, `pivotValues` and `dateRange`
  included, so metrics are read in groups and joined by key. A response stops
  at 15,000 rows with no paging, so the window is split. `DATE_TOO_EARLY` means
  past retention, and the whole window is skipped.
- Member pivots are monthly. LinkedIn drops small counts and keeps the top 100
  values.
- Lead form IDs can be past `Number.MAX_SAFE_INTEGER`. They decode as numbers
  today, so check them if a form ID looks wrong.
- Version is read time.

## Live checks still open

Written from the docs, without a test account yet:

- refresh token rotation, and the Development tier getting refresh tokens
- `submittedAtTimeRange` on leads, `adTargetingEntities?q=urns` for names
- which metric names the API rejects, and real field types
- whether removed conversion rules still list

## VCR

Not recorded yet. Needs an ad account with spend.
