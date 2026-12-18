import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Ref } from "effect";
import { createHash } from "node:crypto";

import type { CalendarSource, IcsClientService } from "../client/client";

import { parseCalendar } from "../client/parse";
import { CalendarSchema } from "../schemas/calendars";
import { EventSchema } from "../schemas/events";

const interval = Duration.minutes(30);
const downloads = 4;

export const icsFeed = Effect.fnUntraced(function* (client: IcsClientService) {
  const sent = yield* Ref.make<ReadonlyMap<string, string>>(new Map());

  const read = (calendar: CalendarSource) =>
    Effect.gen(function* () {
      const body = yield* client.download(calendar);
      const readAt = yield* DateTime.nowAsDate;
      const parsed = yield* parseCalendar(calendar, body);
      if (parsed.skipped > 0) {
        yield* Effect.logWarning("Skipped events without UID or DTSTART").pipe(
          Effect.annotateLogs({ calendar: calendar.id, skipped: parsed.skipped }),
        );
      }
      const hash = createHash("sha256")
        .update(
          JSON.stringify(parsed, (_, value) => (typeof value === "bigint" ? `${value}` : value)),
        )
        .digest("hex");
      return { calendar, readAt, parsed, hash };
    });

  const check = Effect.forEach(client.calendars, read, { concurrency: downloads, discard: true });

  const Calendars = Resource.entity({
    name: "calendars",
    rowSchema: CalendarSchema,
    version: "readAt",
    check,
  });

  const Events = Resource.entity({
    name: "events",
    rowSchema: EventSchema,
    version: "readAt",
    check,
  });

  const changes = Fetch.feed({
    resources: [Calendars, Events],
    cursor: Cursor.isoDateTime(),
    interval,
    fetch: ({ selected }) =>
      Effect.gen(function* () {
        const reads = yield* Effect.forEach(client.calendars, read, { concurrency: downloads });
        const previous = yield* Ref.get(sent);
        const changed = reads.filter((item) => previous.get(item.calendar.id) !== item.hash);
        // Saved before the rows are ingested. A failed ingest parks the feed
        // until restart, which clears this, so no change is lost.
        yield* Ref.set(sent, new Map(reads.map((item) => [item.calendar.id, item.hash])));
        return {
          rows: {
            calendars: selected.has("calendars")
              ? changed.map(({ parsed, readAt }) => ({ ...parsed.calendar, readAt }))
              : [],
            events: selected.has("events")
              ? changed.flatMap(({ parsed, readAt }) =>
                  parsed.events.map((event) => ({ ...event, readAt })),
                )
              : [],
          },
          cursor: yield* Cursor.nowIsoDateTime,
        };
      }),
  });

  return { resources: [Calendars, Events] as const, changes };
});
