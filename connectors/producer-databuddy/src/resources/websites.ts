import { ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Schema } from "effect";

import type { DatabuddyClientService } from "../client/client";

import { WebsiteSchema } from "../schemas/websites";

const changesInterval = Duration.hours(6);

/** Every run reads the full list. A removed website keeps its last row. */
export const websites = (client: DatabuddyClientService) => {
  const decodeRow = Schema.decodeUnknownEffect(WebsiteSchema);

  const list = Effect.gen(function* () {
    const entries = yield* client.listWebsites;
    const version = yield* DateTime.nowAsDate;
    return yield* Effect.forEach(entries, (entry) =>
      decodeRow({ ...entry, version }).pipe(
        Effect.mapError(
          (cause) =>
            new ConnectorError({ message: `Unexpected Databuddy website ${entry.id}`, cause }),
        ),
      ),
    );
  });

  return Resource.entity({
    name: "websites",
    rowSchema: WebsiteSchema,
    version: "version",
    check: client.listWebsites.pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.string(),
      cutoff: Cursor.isoDateTime(),
      fetch: () => list.pipe(Effect.map((rows) => ({ rows, hasMore: false }))),
    }),
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: changesInterval,
      fetch: () =>
        list.pipe(
          Effect.flatMap((rows) =>
            DateTime.now.pipe(Effect.map((now) => ({ rows, cursor: DateTime.formatIso(now) }))),
          ),
        ),
    }),
  });
};
