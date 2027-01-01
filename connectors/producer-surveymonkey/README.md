# SurveyMonkey producer

Syncs one SurveyMonkey account through API v3: surveys with their pages,
questions and options, responses and their answers, collectors, email and SMS
messages and their recipients, contacts and contact lists, folders, webhooks,
the user, teams, workgroups, roles, and the template library.

## Config

| Variable                    | Required | Default |
| --------------------------- | -------- | ------- |
| `SURVEYMONKEY_ACCESS_TOKEN` | yes      | none    |
| `SURVEYMONKEY_REGION`       | no       | `us`    |

## Setup

1. Sign in at [developer.surveymonkey.com](https://developer.surveymonkey.com)
   with the account to sync, and create a **Private** app (a **Draft** app
   works too).
2. In the app's **Scopes**, set every **View** scope to **Optional**. A
   **Required** scope that your plan doesn't have gives a token with no scopes.
   Don't add **Create/Modify** scopes. The connector only reads.
3. Copy the **Access Token** from the app's **Settings** into
   `SURVEYMONKEY_ACCESS_TOKEN`.
4. Set `SURVEYMONKEY_REGION` to `eu` or `ca` if the account lives there.

## Data

- One hourly feed reads the survey list. A survey's `date_modified` moves when
  it is edited or gets responses, about 10 minutes late. Only those surveys are
  read again: their responses from just before the last change, and their
  details when the survey was edited. Once a day, every survey is read in
  full.
- Responses are versioned by `date_modified`. `response_answers` has one row
  per choice picked or text typed. An answer whose `date_modified` is older
  than its response's was removed.
- `surveys` and every daily table are read in full, and sent only when
  something changed. A row whose `readAt` is older than the newest in its
  table was deleted. Pages, questions and options share a `readAt` per survey.
- Everything but surveys and responses is read once a day.
- A deleted response isn't seen. The API has no deleted list. The pages,
  questions, options and responses of a deleted survey stay, so join them to
  `surveys`.
- Responses, contacts, recipients and members hold names, emails, phone
  numbers and IPs. Response `edit_url` and recipient survey links aren't kept.
  Webhook URLs keep only their scheme, host and path.

## Limits

- Draft and private apps get 120 calls a minute and 500 a day. A survey that
  changes costs 1 or 2 calls. The daily read costs about 3 calls per survey,
  so accounts with more than about 100 surveys need a higher limit from
  SurveyMonkey.
- The Basic plan reads up to 25 responses per survey. Past that, SurveyMonkey
  returns error 1005, and the survey feed stops until restart. Basic has no
  email collectors.
- Teams, team templates, workgroups and roles need a Team or Enterprise plan.
  On other plans those tables fail their check, and the rest still sync.
- Webhooks aren't used: each needs a list of surveys or collectors, and only
  sends IDs.

## Demo data

`pnpm demo --size 8MiB` writes made-up SurveyMonkey data without credentials.
See the Connector Kit README for the flags and the variables it needs.

A team of four with an address book, folders and the template library is
written once. Each group is one survey with its questions, a web link, now and
then an email invitation, and its responses.

## Local development

```bash
cd connectors/producer-surveymonkey
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
