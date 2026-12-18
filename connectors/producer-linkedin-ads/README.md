# LinkedIn Ads producer

Syncs LinkedIn ad accounts and what's in them: campaign groups, campaigns,
creatives and the posts they show, conversion rules, audiences, lead forms and
leads. It also syncs reports by day and month for accounts, campaign groups,
campaigns and creatives, breakdowns by conversion, device and placement, and
monthly audience demographics such as job title and company size.

## Config

| Variable                     | Required | Default       |
| ---------------------------- | -------- | ------------- |
| `LINKEDIN_ADS_CLIENT_ID`     | yes      | none          |
| `LINKEDIN_ADS_CLIENT_SECRET` | yes      | none          |
| `LINKEDIN_ADS_REFRESH_TOKEN` | yes      | none          |
| `LINKEDIN_ADS_ACCOUNT_IDS`   | no       | every account |
| `LINKEDIN_ADS_START_DATE`    | no       | 2 years ago   |
| `LINKEDIN_ADS_LOOKBACK_DAYS` | no       | 30            |

`LINKEDIN_ADS_ACCOUNT_IDS` is a comma-separated list of ad account IDs. Leave
it out to read every account the member has a role on.

## Setup

1. Create an app at [LinkedIn Developers](https://www.linkedin.com/developers/apps),
   linked to a LinkedIn Page you admin.
2. On the Products tab, request **Advertising API**. LinkedIn reviews it. The
   Development tier reads the ad accounts of the people who sign in.
3. Add a redirect URL on the Auth tab, and sign in with the scopes `r_ads` and
   `r_ads_reporting`. The member needs a role on the ad accounts, Viewer is
   enough.
4. Swap the code for tokens and keep the refresh token.

Optional tables need more:

- `lead_forms` and `lead_form_responses` need the **Lead Sync API** product and
  the `r_marketing_leadgen_automation` scope.
- `posts` needs `r_organization_social` and a role on the company page.

Without them, these tables fail their check and the others still run.

The refresh token lasts a year from the first sign-in, and refreshing doesn't
extend it. Sign in again before it ends.

## Data

- `version` is the time the row was read. LinkedIn has no reliable change time.
- Keys and links are LinkedIn URNs, such as `urn:li:sponsoredCampaign:123`. Lead
  IDs are LinkedIn's string IDs.
- Report keys join the account ID, the pivot values and the day with `|`.
- Report days are in UTC. Monthly rows use the first day of the month.
- Costs are `double` in the account currency and in USD. Counts are `long`.
- Budgets and bids keep LinkedIn's decimal string in `amount`.
- Targeting, creative content and lead answers are JSON strings.
- `lead_form_responses.formResponse` holds the lead's answers, such as name and
  work email.
- Removed campaigns, creatives and other objects stay, with their status.
- Demographics only list the top 100 values per pivot each month, and leave out
  small counts. They don't add up to the account total, and they come 1 to 2
  days late. `valueName` is the readable name of the value, such as a job title.

## Demo data

`pnpm demo --size 64MiB` writes made-up LinkedIn Ads data without LinkedIn
credentials. See the Connector Kit README for the flags and the variables it
needs.

One ad account with its campaign groups, campaigns, creatives, posts, conversion
rules, audiences and lead form is written once. Each group is one day of reports
and leads, counting back from today, for 2 years. Campaigns only have reports
while they run, and creative, device and placement rows add up to the campaign.

## Limits

- LinkedIn limits calls per app and per member each day, and resets at midnight
  UTC. A limit error waits and tries again, up to 10 minutes apart.
- Objects have no changed-since filter, so changes read them all again every
  hour. Posts every 6 hours.
- Reports read the last `LINKEDIN_ADS_LOOKBACK_DAYS` again every 6 hours, since
  conversions arrive late.
- A report response stops at 15,000 rows. A window that hits it is split in
  half and read again.
- Leads read only the ones sent since the last run.

## Local development

```bash
cd connectors/producer-linkedin-ads
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).

To record the VCR cassette, put `LINKEDIN_ADS_ACCESS_TOKEN` in `.env`, delete
`test/__cassettes__/api.vcr.test.cassette`, and run `pnpm test:ci`.
