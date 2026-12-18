# iCalendar producer

Syncs calendars and their events from one or more iCalendar (.ics) feeds: a
Google Calendar secret address, a published Outlook or iCloud calendar, or any
CalDAV server's export URL. There is no API. Each read downloads the whole file.

## Config

| Variable            | Required | Default |
| ------------------- | -------- | ------- |
| `ICS_CALENDAR_URLS` | yes      | none    |

`ICS_CALENDAR_URLS` is one or more feed URLs, split by new lines or commas.
`webcal://` URLs work, and are read over `https`. Plain `http` isn't allowed.

## Setup

- Google Calendar: open Settings, pick the calendar, and copy **Secret address
  in iCal format**. On work accounts, an admin may block calendar sharing.
- Outlook on the web: Settings > Shared calendars > **Publish a calendar**, then
  copy the ICS link.
- iCloud: share the calendar as a **Public Calendar** and copy the link.

Private feed URLs hold a token, so treat them as passwords. The connector never
writes them to a table or a log. It keeps only a hash and the host.

## Data

- `calendars` has one row per feed URL. Its `id` is a hash of the URL. If you
  reset a secret address, the calendar gets a new `id`, and the old rows stay.
- `events` has one row per VEVENT. A recurring event is one row, not one row
  per date. Use `recurrenceRule`, `recurrenceDates` and `exceptionDates` to
  get its dates.
- If one date of a recurring event is changed, that date gets its own row,
  with `recurrenceId`. A cancelled date is a row with `status` `CANCELLED`.
- Times are UTC. All-day events start at midnight UTC with `allDay` set.
  `end` is exclusive.
- `readAt` is the download time. A calendar and its events from one download
  share it.
- **Removed events:** an event that left the feed keeps its last row, with a
  `readAt` older than its calendar's. To get the current events, join on
  `calendarId` and keep the rows where the two match. Some feeds drop old
  events without deleting them, so nothing is marked deleted.
- A URL removed from the config keeps its rows.
- Events have titles, notes, locations, and the names and emails of the
  organizer and attendees.

## Limits

- Feeds are read every 30 minutes. Providers cache them, so Google and Outlook
  can be minutes to hours behind the calendar.
- A calendar that didn't change sends nothing. After a restart, the first run
  sends every calendar once.
- If any URL fails, the feed stops with the error in status until the connector
  restarts. Use `check` to test the URLs first.
- Events without UID or DTSTART are skipped with a warning.

## Demo data

`pnpm demo --size 8MiB` writes made-up calendars without any feed. See the
Connector Kit README for the flags and the variables it needs.

Each group is one calendar with about 40 events over the last year and the next
three months. Two recurring events each have one moved date and some cancelled
dates. Organizers and attendees come from a fixed list of people.

## Local development

```bash
cd connectors/producer-ics
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
