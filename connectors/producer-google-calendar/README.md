# Google Calendar producer

Syncs one Google account: its calendars, events, sharing rules and settings.
It polls every 5 minutes with sync tokens, so a run only reads what changed.

## Config

| Variable                        | Required | Default        |
| ------------------------------- | -------- | -------------- |
| `GOOGLE_CALENDAR_CLIENT_ID`     | yes      | none           |
| `GOOGLE_CALENDAR_CLIENT_SECRET` | yes      | none           |
| `GOOGLE_CALENDAR_REFRESH_TOKEN` | yes      | none           |
| `GOOGLE_CALENDAR_IDS`           | no       | every calendar |

`GOOGLE_CALENDAR_IDS` takes calendar IDs split by commas, and `primary` works
for the account's own calendar. Leave it empty and new calendars are picked up
too.

## Setup

1. Create a Google Cloud project and enable the Google Calendar API.
2. Set up the OAuth consent screen. Workspace can use **Internal**. Gmail needs
   **External**, published **In production**: in **Testing**, Google expires
   refresh tokens after 7 days.
3. Create an OAuth client and get a refresh token with these scopes, for
   example in the OAuth Playground:
   - `https://www.googleapis.com/auth/calendar.calendarlist.readonly`
   - `https://www.googleapis.com/auth/calendar.calendars.readonly`
   - `https://www.googleapis.com/auth/calendar.events.readonly`
   - `https://www.googleapis.com/auth/calendar.acls.readonly`
   - `https://www.googleapis.com/auth/calendar.settings.readonly`

`calendar.readonly` isn't enough on its own, since it can't read sharing rules.

## Data

- `events` has one row per event. A recurring event is one row, plus a row for
  each date that was moved or skipped. `event_instances` has every date, up to
  the 730 Google expands a series to.
- Event and rule keys are `{calendarId}:{id}`, because a meeting has the same
  event ID on every guest's calendar.
- All-day events start at midnight UTC, with `allDay` set.
- Deleted events get `_af_deleted: true`. A skipped date stays in `events` with
  `status` `cancelled`, since Google keeps it while the series lives. In
  `event_instances` it's deleted.
- `acl_rules` only covers calendars the account owns. Google hides the rules
  from everyone else.
- A calendar that leaves the list is deleted, but its events and rules keep
  their last rows. Taking a calendar out of `GOOGLE_CALENDAR_IDS` deletes
  nothing.
- Events hold titles, notes, locations, meeting links, dial-in codes, and guest
  names and emails.

## Limits

- The first run reads each calendar's full history, 2,500 events per calendar
  a run.
- Google keeps deleted events only for a while. If the connector is off long
  enough for its sync token to expire, a delete in that gap can be missed.
- Large events can leave out guests (`attendeesOmitted`), and calendars shared
  as free/busy only have no event details.

## Demo data

`pnpm demo --size 8MiB` writes made-up data. Each group is a team calendar with
its sharing rules and about 40 events, with recurring series, moved and
skipped dates, and a deleted event.

## Local development

```bash
cd connectors/producer-google-calendar
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
