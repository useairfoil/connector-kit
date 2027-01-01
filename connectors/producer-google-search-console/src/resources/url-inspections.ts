import { ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Schema } from "effect";

import type { SearchConsoleClientService } from "../client/client";
import type { SearchConsoleConfig } from "../manifest";

import { UrlInspectionSchema } from "../schemas/url-inspections";
import { addDays, Day, dayOf } from "./days";

// Google allows 2,000 inspections a day per site. Leave room for other tools.
const maxUrls = 1_000;
const windowDays = 28;
// Final data is about 3 days late.
const finalLagDays = 3;
const batchSize = 20;
// A run starts once a day. This only sets how soon after midnight it starts.
const changesInterval = Duration.hours(1);

const cursorError = (cause: Schema.SchemaError) =>
  new ConnectorError({ message: "Invalid Search Console cursor", cause });

/**
 * `offset` is the next page in the URL list while a run is split. `doneOn` is
 * the Pacific day the last run finished, so restarts don't inspect again.
 */
const ChangesCursorSchema = Schema.fromJsonString(
  Schema.Struct({ offset: Schema.optional(Schema.Int), doneOn: Schema.optional(Day) }),
);

// The first cursor is the backfill cutoff, a plain ISO time.
const ChangesCursorCodec = Schema.Union([ChangesCursorSchema, Schema.DateTimeUtcFromString]);

/** The API only inspects URLs under the property. */
const underSite = (siteUrl: string) => (url: string) => {
  if (!siteUrl.startsWith("sc-domain:")) return url.startsWith(siteUrl);
  const domain = siteUrl.slice("sc-domain:".length);
  const host = URL.canParse(url) ? new URL(url).hostname : "";
  return host === domain || host.endsWith(`.${domain}`);
};

/**
 * Inspects the pages with the most clicks in web search, up to the daily
 * budget. The API can't list a site's URLs, so pages never seen in search are
 * not inspected.
 */
export const urlInspections = (
  client: SearchConsoleClientService,
  config: Pick<SearchConsoleConfig, "siteUrl">,
) => {
  const decodeRow = Schema.decodeUnknownEffect(UrlInspectionSchema);

  // Sorted by URL, so offsets stay stable between fetches of one run.
  const listUrls = Effect.gen(function* () {
    const today = dayOf(yield* DateTime.now);
    const response = yield* client.query("url_inspections", {
      day: addDays(today, -finalLagDays - windowDays + 1),
      endDay: addDays(today, -finalLagDays),
      type: "web",
      dimensions: ["page"],
      aggregationType: "byPage",
      rowLimit: maxUrls,
      startRow: 0,
    });
    return (response.rows ?? [])
      .flatMap((row) => row.keys ?? [])
      .filter(underSite(config.siteUrl))
      .toSorted();
  });

  const inspect = (url: string) =>
    Effect.gen(function* () {
      const result = yield* client.inspect(url);
      const version = yield* DateTime.nowAsDate;
      return yield* decodeRow({
        ...result,
        id: JSON.stringify([config.siteUrl, url]),
        version,
        site_url: config.siteUrl,
        url,
      }).pipe(
        Effect.mapError(
          (cause) =>
            new ConnectorError({
              message: `Unexpected Search Console inspection of ${url}`,
              cause,
            }),
        ),
      );
    });

  const inspectBatch = (offset: number) =>
    Effect.gen(function* () {
      const urls = yield* listUrls;
      const batch = urls.slice(offset, offset + batchSize);
      const rows = yield* Effect.forEach(batch, inspect, { concurrency: 2 });
      const next = offset + batch.length;
      return { rows, next: next < urls.length ? Option.some(next) : Option.none() };
    });

  return Resource.entity({
    name: "url_inspections",
    rowSchema: UrlInspectionSchema,
    version: "version",
    // Only lists pages, so the check doesn't use the inspection quota.
    check: listUrls.pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor }) =>
        inspectBatch(typeof pageCursor === "number" ? pageCursor : 0).pipe(
          Effect.map(({ rows, next }) =>
            Option.match(next, {
              onNone: () => ({ rows, hasMore: false }),
              onSome: (offset) => ({ rows, hasMore: true, nextPageCursor: offset }),
            }),
          ),
        ),
    }),
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const decoded = yield* Schema.decodeUnknownEffect(ChangesCursorCodec)(
            String(cursor),
          ).pipe(Effect.mapError(cursorError));
          // Backfill inspects every page on the cutoff day, at the same time.
          const state = DateTime.isDateTime(decoded) ? { doneOn: dayOf(decoded) } : decoded;
          const today = dayOf(yield* DateTime.now);
          const encode = (next: typeof state) =>
            Schema.encodeEffect(ChangesCursorSchema)(next).pipe(Effect.mapError(cursorError));

          if (state.offset === undefined && state.doneOn === today) {
            return { rows: [], cursor: yield* encode(state) };
          }
          const { rows, next } = yield* inspectBatch(state.offset ?? 0);
          return {
            rows,
            cursor: yield* encode(
              Option.isSome(next)
                ? { offset: next.value, doneOn: state.doneOn }
                : { doneOn: today },
            ),
            hasMore: Option.isSome(next),
          };
        }),
    }),
  });
};
