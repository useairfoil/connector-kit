import { ConnectorError } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option, Schema } from "effect";

import type { SearchConsoleClientService, SearchType } from "../../client/client";
import type { QueryResponse } from "../../schemas/api";
import type { ReportSpec } from "./spec";

// The largest page the API returns.
export const pageSize = 25_000;
// The API returns at most this many rows a day per search type, the top ones by clicks.
const dailyRowCap = 50_000;

export type ReportPage<Row> = {
  readonly rows: ReadonlyArray<Row>;
  readonly next: Option.Option<number>;
};

type ReportRow = NonNullable<QueryResponse["rows"]>[number];

const pairs = (columns: Readonly<Record<string, string | undefined>>) =>
  Object.entries(columns).flatMap(([column, name]) =>
    name === undefined ? [] : [[column, name] as const],
  );

export const readPage = <Row extends object>(
  client: SearchConsoleClientService,
  siteUrl: string,
  spec: ReportSpec<Row>,
  options: {
    readonly day: string;
    readonly type: SearchType;
    readonly startRow: number;
    readonly rowLimit?: number;
  },
): Effect.Effect<ReportPage<Row>, ConnectorError> =>
  Effect.gen(function* () {
    // The API rejects Discover grouped by device, so those rows have no device.
    const columns = pairs(spec.dimensions).filter(
      ([, name]) => !(options.type === "discover" && name === "device"),
    );
    const rowLimit = options.rowLimit ?? pageSize;
    const response = yield* client.query(spec.name, {
      day: options.day,
      type: options.type,
      dimensions: columns.map(([, name]) => name),
      aggregationType: spec.aggregationType,
      rowLimit,
      startRow: options.startRow,
    });
    const version = yield* DateTime.nowAsDate;
    const decodeRow = Schema.decodeUnknownEffect(spec.rowSchema);

    const toRow = (row: ReportRow) => {
      const keys = row.keys ?? [];
      return decodeRow({
        id: JSON.stringify([siteUrl, options.day, options.type, ...keys]),
        version,
        site_url: siteUrl,
        date: options.day,
        search_type: options.type,
        ...Object.fromEntries(columns.map(([column], index) => [column, keys[index]])),
        clicks: row.clicks,
        impressions: row.impressions,
        ctr: row.ctr,
        position: row.position,
      }).pipe(
        Effect.mapError(
          (cause) =>
            new ConnectorError({
              message: `Unexpected Search Console row in ${spec.name} for ${options.day} ${options.type}`,
              cause,
            }),
        ),
      );
    };

    const rows = yield* Effect.forEach(response.rows ?? [], toRow);
    const read = options.startRow + rows.length;
    // A full page may have more after it. The API answers past the end with no rows.
    if (rows.length === rowLimit && read < dailyRowCap) {
      return { rows, next: Option.some(read) };
    }
    if (read >= dailyRowCap) {
      yield* Effect.logWarning("Search Console report hit the daily row limit").pipe(
        Effect.annotateLogs({ report: spec.name, day: options.day, type: options.type }),
      );
    }
    return { rows, next: Option.none() };
  });
