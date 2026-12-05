# Cal.com producer

Syncs a Cal.com user's or organization's scheduling data: bookings with their
calendar references, Cal Video sessions and recordings, event types and their
history, schedules, out of office, users, teams and memberships, workflows,
webhooks, contacts, calendars, video apps, Cal Events and their guests. With
organization scope it also syncs attributes, routing forms and their responses.

## Config

| Variable         | Required | Default               |
| ---------------- | -------- | --------------------- |
| `CALCOM_API_KEY` | yes      | none                  |
| `CALCOM_API_URL` | no       | `https://api.cal.com` |
| `CALCOM_SCOPE`   | no       | `user`                |

## Setup

1. In Cal.com, open **Settings > Developer > API keys** and click **New**.
2. Pick an expiry. When the key expires, every table fails until you add a new
   one.
3. Copy the key into `CALCOM_API_KEY`. Cal.com shows it only once.

API keys can't be limited to reading. The connector only sends `GET` requests.

Use `CALCOM_API_URL=https://api.cal.eu` for the EU region, or your own server's
URL.

## Scope

- `user` reads the key's own user, and the teams it belongs to.
- `organization` reads the whole organization. It needs a key from an org
  admin. `attributes`, `routing_forms` and `routing_form_responses` work only
  here, and fail their check with `user`.

In `user` scope, team memberships need team admin. Teams the user can't read
are skipped, with a warning in the log. Hidden team event types also need team
admin. Other members get only the public ones.

## Data

- `bookings` and `routing_form_responses` are read with a backfill, then every
  5 minutes from their update time. Each read starts 5 minutes early, so a
  slow write isn't missed.
- The other tables are read in full every hour. If nothing changed, nothing is
  written.
- Booking `version` is `updatedAt`. Cal.com sets it on create, cancel and
  reschedule.
- Routing form responses have no update time in the API, so `readAt` is their
  version.
- `events` has the user's own and co-hosted Cal Events, and every event of
  their teams. `event_registrations` has the guests of all of them.
- Cal.com has no delete feed. In hourly tables, a row whose `readAt` is older
  than the newest in its table was deleted. A deleted booking or form response
  keeps its last row.
- `booking_references` is read for each booking in the backfill, and again when
  a booking changes. It's one call per booking, so the backfill takes about a
  minute per 100 bookings.
- `video_sessions` and `video_recordings` are read for past Cal Video meetings:
  in the backfill, then every hour for meetings that started in the last 6
  hours. The sessions endpoint allows 60 calls a minute. Recordings have no
  download link, since Cal.com's links last an hour.
- Event type history needs the event type's owner or an admin. Event types the
  user can't read it for are skipped.
- Webhooks are stored without their signing secret or header values.
- Booking answers, form responses and metadata are JSON text, since each event
  type or form has its own fields.
- Bookings, guests, contacts, users, video sessions, history and form responses
  hold names, emails, phone numbers and free-text answers.

## Limits

- Cal.com allows 120 requests a minute per key. The connector stays within it,
  and waits when Cal.com says to.
- Webhooks aren't used. Changes come from polling, so they show up within 5
  minutes.

## Demo data

`pnpm demo --size 8MiB` writes made-up Cal.com data without credentials. See
the Connector Kit README for the flags and the variables it needs.

The organization, its teams, people, event types and their history, schedules,
forms, a webhook and Cal Events are written once. Each group is one booking
during the host's working hours, about 6 a day going back, with its calendar
references. Past Cal Video meetings have a session, and some a recording. Some
team bookings have the routing form response that led to them, and some guests
sign up for a Cal Event.

## Local development

```bash
cd connectors/producer-calcom
pnpm sandbox
```

`pnpm start` runs the hosted connector. It needs the Wings and PostgreSQL
variables from the [Connector Kit README](../../packages/connector-kit/README.md).
