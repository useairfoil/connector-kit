import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, type Option } from "effect";

import type { AmplitudeClientService } from "../client/client";

import { EventSchema } from "../schemas/events";
import { firstDay } from "./shared";

const HOUR = Duration.toMillis(Duration.hours(1));

/**
 * The export picks events by upload hour, and has an hour about 2 hours after
 * it ends. Hours before this one are ready, with an hour to spare.
 */
const readyBefore = (millis: number) => millis - (millis % HOUR) - 3 * HOUR;

/** `YYYYMMDDTHH`, the export's UTC hour. */
const exportHour = (millis: number) =>
  new Date(millis).toISOString().slice(0, 13).replaceAll("-", "");

const readHour = (client: AmplitudeClientService, hour: number) =>
  client.export(EventSchema, exportHour(hour));

export const makeEvents = (client: AmplitudeClientService, startDate: Option.Option<string>) =>
  Resource.entity({
    name: "events",
    rowSchema: EventSchema,
    version: "server_upload_time",
    check: DateTime.now.pipe(
      Effect.flatMap((now) => readHour(client, readyBefore(DateTime.toEpochMillis(now)) - HOUR)),
      Effect.asVoid,
    ),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) => {
        const stop = readyBefore(Date.parse(String(cutoff)));
        const hour =
          typeof pageCursor === "number"
            ? pageCursor
            : Date.parse(`${firstDay(startDate, stop)}T00:00:00Z`);

        if (hour >= stop) return Effect.succeed({ rows: [], hasMore: false });

        return readHour(client, hour).pipe(
          Effect.map((rows) => ({
            rows,
            nextPageCursor: hour + HOUR,
            hasMore: hour + HOUR < stop,
          })),
        );
      },
    }),
    // The cursor is a time, and the next hour to read is `readyBefore` it. So
    // the first cursor, the backfill cutoff, starts where the backfill ended.
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: Duration.minutes(15),
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const hour = readyBefore(Date.parse(String(cursor)));
          const stop = readyBefore(DateTime.toEpochMillis(yield* DateTime.now));

          if (hour >= stop) return { rows: [], cursor: String(cursor) };

          const rows = yield* readHour(client, hour);
          const next = hour + HOUR;

          return {
            rows,
            cursor: new Date(next + 3 * HOUR).toISOString(),
            hasMore: next < stop,
          };
        }),
    }),
  });
