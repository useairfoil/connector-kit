# Google Search Console producer

Syncs Google Search results for one Search Console property: totals by country
and device, pages, queries, search appearance, sitemaps, and the index status
of pages. It backfills each report day by day and reads recent days again,
because their numbers are only final a few days later.

## Config

| Variable            | Required | Default        |
| ------------------- | -------- | -------------- |
| `GSC_SITE_URL`      | yes      | none           |
| `GSC_CLIENT_EMAIL`  | yes      | none           |
| `GSC_PRIVATE_KEY`   | yes      | none           |
| `GSC_START_DATE`    | no       | 16 months back |
| `GSC_LOOKBACK_DAYS` | no       | 5              |

## Setup

1. In Google Cloud, enable the **Google Search Console API** for a project.
2. Create a service account in that project. It needs no roles. Add a JSON key
   and download it.
3. In Search Console, open the property, go to Settings > Users and permissions,
   and add the service account's email as a **Restricted** user.
4. Set `GSC_CLIENT_EMAIL` and `GSC_PRIVATE_KEY` from `client_email` and
   `private_key` in the key file. `GSC_SITE_URL` is the property as Search
   Console shows it: `sc-domain:example.com` for a domain property, or the full
   URL with the trailing slash for a URL prefix property.

## Data

- Reports have one row per day, search type, and dimension values. The key is a
  JSON array of the site URL, the day, the search type, and the dimension
  values.
- Days are Pacific time. Only final data is read, usually 2-3 days late.
- `queries` only has web, image, video, and news. Google has no queries for the
  other search types.
- Discover rows have no device or position.
- `site_totals` and `pages` have exact clicks and impressions. `pages` uses the
  canonical URL.
- `queries` leaves out rare queries that Google keeps private, so it adds up to
  less than `site_totals`.
- `sitemaps` is read in full every 6 hours. A removed sitemap keeps its last
  row. Sitemaps listed only inside a sitemap index aren't read.
- The API can't list a site's URLs, so `url_inspections` only has pages seen in
  web search in the last 28 days.
- When a later read of a day drops a row, the old row stays.
- Queries and page URLs can hold personal data.

## Limits

- `pages` and `queries` get at most 50,000 rows a day per search type, the top
  ones by clicks. Larger sites lose the long tail. The connector logs a warning
  when a day hits it.
- Search Console keeps about 16 months, so the backfill can't go further back.
- Page and query reports use the most load quota. The connector sends at most
  2 requests at once. A used-up quota waits and tries again.
- Each run reads the last `GSC_LOOKBACK_DAYS` again, every 6 hours.
- Google allows 2,000 URL inspections a day per site. The connector inspects
  the 1,000 pages with the most clicks, once a day.

## Demo data

`pnpm demo --size 8MiB` writes made-up Search Console data without Search
Console credentials. See the Connector Kit README for the flags and the
variables it needs.

The sitemaps and page inspections of a made-up store are written once. Each
group is one day of every report, counting back from 3 days ago. It stops after
16 months. Pages add up to the totals, and every query points to a page in
`pages`.

## Local development

```bash
cd connectors/producer-google-search-console
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
