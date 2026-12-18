import { type ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option, Schema } from "effect";

import type { AmplitudeClientService, Params } from "../client/client";

import {
  DailySessionLengthSchema,
  DailyUsageSchema,
  DailyUserCompositionSchema,
  LtvResponseSchema,
  ltvMetrics,
  RevenueLtvSchema,
  SeriesResponseSchema,
} from "../schemas/reports";
import { UserPropertyFields } from "../schemas/taxonomy";
import { DAY, daily, decodeCursor, firstDay, isoDay } from "./shared";

const PassSchema = Schema.Struct({ next: Schema.String, end: Schema.String });

const decodePass = decodeCursor(Schema.Struct({ pass: Schema.optional(PassSchema) }));

const addDays = (day: string, days: number) => isoDay(Date.parse(day) + days * DAY);

/**
 * Report numbers move as late events arrive. The first pass reads from the
 * start date. Then once a day a pass reads the last `lookback` days again.
 * Each fetch reads `window` days.
 */
const report = <Row extends object>(options: {
  readonly startDate: Option.Option<string>;
  readonly lookback: number;
  readonly window: number;
  readonly read: (start: string, end: string) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>;
}) =>
  Fetch.changes({
    cursor: Cursor.string(),
    interval: daily,
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const now = DateTime.toEpochMillis(yield* DateTime.now);
        const today = isoDay(now);

        const saved = yield* decodePass(cursor);
        const pass = Option.isNone(saved)
          ? { next: firstDay(options.startDate, now), end: today }
          : (saved.value.pass ?? { next: addDays(today, -options.lookback), end: today });

        const windowEnd = addDays(pass.next, options.window - 1);
        const last = windowEnd < pass.end ? windowEnd : pass.end;

        const rows = yield* options.read(pass.next, last);
        const readAt = yield* DateTime.nowAsDate;
        const done = last >= pass.end;

        return {
          rows: rows.map((row) => ({ ...row, readAt })),
          cursor: JSON.stringify(done ? {} : { pass: { next: addDays(last, 1), end: pass.end } }),
          hasMore: !done,
        };
      }),
  });

/** Dashboard REST wants days as `YYYYMMDD`. */
const range = (start: string, end: string): Params => ({
  start: start.replaceAll("-", ""),
  end: end.replaceAll("-", ""),
});

/** The first segment's value per day. Days come as `YYYY-MM-DD`, sometimes with a time. */
const byDay = (client: AmplitudeClientService, path: string, params: Params) =>
  client
    .json(SeriesResponseSchema, { api: "analytics", path, params })
    .pipe(
      Effect.map(
        ({ data }) =>
          new Map(
            data.xValues.map((day, index) => [day.slice(0, 10), data.series[0]?.[index] ?? 0]),
          ),
      ),
    );

const builtInProperties = [
  "version",
  "country",
  "city",
  "region",
  "DMA",
  "language",
  "platform",
  "os",
  "device",
  "start_version",
  "paying",
] as const;

// Composition fails for a property the project never tracked, so only the
// ones Taxonomy lists are read.
const trackedProperties = (client: AmplitudeClientService) =>
  client
    .json(
      Schema.Struct({
        data: Schema.Array(Schema.Struct({ user_property: UserPropertyFields.user_property })),
      }),
      { api: "analytics", path: "/api/2/taxonomy/user-property" },
    )
    .pipe(
      Effect.map(({ data }) => {
        const tracked = new Set(data.map((row) => row.user_property.toLowerCase()));
        return builtInProperties.filter((property) => tracked.has(property.toLowerCase()));
      }),
    );

/** `Dec 09`, how revenue LTV names a day. */
const ltvLabel = (day: string) =>
  new Date(day).toLocaleString("en-US", { month: "short", day: "2-digit", timeZone: "UTC" });

const days = (start: string, end: string) =>
  Array.from({ length: (Date.parse(end) - Date.parse(start)) / DAY + 1 }, (_, index) =>
    addDays(start, index),
  );

export const makeReports = (client: AmplitudeClientService, startDate: Option.Option<string>) => {
  const usage = (start: string, end: string) =>
    Effect.all([
      byDay(client, "/api/2/users", { ...range(start, end), m: "active", i: 1 }),
      byDay(client, "/api/2/users", { ...range(start, end), m: "new", i: 1 }),
      byDay(client, "/api/2/sessions/average", range(start, end)),
      byDay(client, "/api/2/sessions/peruser", range(start, end)),
    ]).pipe(
      Effect.map(([active, fresh, length, perUser]) =>
        days(start, end).map((date) => ({
          date,
          active_users: BigInt(active.get(date) ?? 0),
          new_users: BigInt(fresh.get(date) ?? 0),
          average_session_seconds: length.get(date) ?? 0,
          sessions_per_user: perUser.get(date) ?? 0,
        })),
      ),
    );

  const composition = (date: string) =>
    trackedProperties(client).pipe(
      Effect.flatMap((properties) =>
        Effect.forEach(properties, (property) =>
          client
            .json(SeriesResponseSchema, {
              api: "analytics",
              path: "/api/2/composition",
              params: { ...range(date, date), p: property },
            })
            .pipe(
              Effect.map(({ data }) =>
                data.xValues.map((value, index) => ({
                  id: `${date}:${property}:${value}`,
                  date,
                  property,
                  value,
                  users: BigInt(data.series[0]?.[index] ?? 0),
                })),
              ),
            ),
        ),
      ),
      Effect.map((rows) => rows.flat()),
    );

  const sessionLengths = (date: string) =>
    client
      .json(SeriesResponseSchema, {
        api: "analytics",
        path: "/api/2/sessions/length",
        params: range(date, date),
      })
      .pipe(
        Effect.map(({ data }) =>
          data.xValues.map((bucket, index) => ({
            id: `${date}:${bucket}`,
            date,
            bucket,
            sessions: BigInt(data.series[0]?.[index] ?? 0),
          })),
        ),
      );

  // Days come as `r1d`, `r2d` and so on.
  const dayValues = (values: Readonly<Record<string, number>>) =>
    Object.entries(values)
      .flatMap(([key, value]) => {
        const match = /^r(\d+)d$/.exec(key);
        return match ? [[Number(match[1]), value] as const] : [];
      })
      .sort(([a], [b]) => a - b)
      .map(([, value]) => value);

  const ltv = (start: string, end: string) =>
    Effect.forEach(ltvMetrics, (metric, m) =>
      client
        .json(LtvResponseSchema, {
          api: "analytics",
          path: "/api/2/revenue/ltv",
          params: { ...range(start, end), m, i: 1 },
        })
        .pipe(
          Effect.map(({ data }) => {
            const values = data.series[0]?.values ?? {};
            return days(start, end).flatMap((date) => {
              const day = values[ltvLabel(date)];
              return day === undefined || !day.count
                ? []
                : [
                    {
                      id: `${date}:${metric}`,
                      date,
                      metric,
                      days: dayValues(day),
                      users: BigInt(day.count ?? 0),
                      paying: BigInt(day.paid ?? 0),
                      total_amount: day.total_amount ?? 0,
                    },
                  ];
            });
          }),
        ),
    ).pipe(Effect.map((rows) => rows.flat()));

  const check = DateTime.now.pipe(
    Effect.flatMap((now) => {
      const today = isoDay(DateTime.toEpochMillis(now));
      return client.json(SeriesResponseSchema, {
        api: "analytics",
        path: "/api/2/users",
        params: range(today, today),
      });
    }),
  );

  return [
    Resource.entity({
      name: "daily_usage",
      rowSchema: DailyUsageSchema,
      version: "readAt",
      check: Effect.asVoid(check),
      changes: report({ startDate, lookback: 30, window: 365, read: usage }),
    }),
    Resource.entity({
      name: "daily_user_composition",
      rowSchema: DailyUserCompositionSchema,
      version: "readAt",
      check: Effect.asVoid(trackedProperties(client)),
      changes: report({ startDate, lookback: 30, window: 1, read: composition }),
    }),
    Resource.entity({
      name: "daily_session_lengths",
      rowSchema: DailySessionLengthSchema,
      version: "readAt",
      check: Effect.asVoid(check),
      changes: report({ startDate, lookback: 30, window: 1, read: sessionLengths }),
    }),
    // Day labels have no year, so a window stays under a year.
    Resource.entity({
      name: "revenue_ltv",
      rowSchema: RevenueLtvSchema,
      version: "readAt",
      check: Effect.asVoid(check),
      changes: report({ startDate, lookback: 181, window: 180, read: ltv }),
    }),
  ];
};
