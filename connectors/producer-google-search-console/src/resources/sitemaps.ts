import { ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Schema } from "effect";

import type { SearchConsoleClientService } from "../client/client";
import type { SearchConsoleConfig } from "../manifest";

import { SitemapSchema } from "../schemas/sitemaps";

// Google reads sitemaps every few days, so a few reads a day is plenty.
const changesInterval = Duration.hours(6);

/** Every run reads the full list. A removed sitemap keeps its last row. */
export const sitemaps = (
  client: SearchConsoleClientService,
  config: Pick<SearchConsoleConfig, "siteUrl">,
) => {
  const decodeRow = Schema.decodeUnknownEffect(SitemapSchema);

  const list = Effect.gen(function* () {
    const entries = yield* client.listSitemaps;
    const version = yield* DateTime.nowAsDate;
    return yield* Effect.forEach(entries, (entry) =>
      decodeRow({
        ...entry,
        id: JSON.stringify([config.siteUrl, entry.path]),
        version,
        site_url: config.siteUrl,
      }).pipe(
        Effect.mapError(
          (cause) =>
            new ConnectorError({
              message: `Unexpected Search Console sitemap ${entry.path}`,
              cause,
            }),
        ),
      ),
    );
  });

  return Resource.entity({
    name: "sitemaps",
    rowSchema: SitemapSchema,
    version: "version",
    check: client.listSitemaps.pipe(Effect.asVoid),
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
