import { ConnectorError, Cursor, Fetch, type Identified } from "@useairfoil/connector-kit";
import { Array, DateTime, Duration, Effect, Option, Schema } from "effect";

import type { LinkedInAdsConfig } from "../manifest";

import {
  accountUrn,
  ApiFailure,
  type LinkedInAdsClientService,
  type Query,
  restliList,
} from "../client/client";
import { ElementSchema } from "../schemas/analytics";
import { type Accounts, checkFirstAccount } from "./accounts";

// Most changes are late conversions, so a few runs a day is enough.
const changesInterval = Duration.hours(6);
// A request takes 20 fields, and `pivotValues` and `dateRange` are two.
const metricsPerRequest = 18;
// LinkedIn cuts a response at 15,000 rows and doesn't page.
const maxRows = 15_000;

type Granularity = "DAILY" | "MONTHLY";

export type AnalyticsSpec<Row extends object> = {
  readonly name: string;
  readonly rowSchema: Schema.Decoder<Row> & Identified<"id">;
  readonly granularity: Granularity;
  /** One request set per entry. Several pivots use the statistics finder. */
  readonly pivotSets: ReadonlyArray<ReadonlyArray<string>>;
  readonly metrics: ReadonlyArray<string>;
  /** Days per request. Monthly tables read whole months. */
  readonly windowDays: number;
  /** The row's own columns, from the pivot set and its values. */
  readonly dimensions: (
    pivots: ReadonlyArray<string>,
    values: ReadonlyArray<string>,
  ) => Readonly<Record<string, string>>;
  /** Runs on the rows of a window before they are sent. */
  readonly enrich?: (rows: ReadonlyArray<Row>) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>;
};

type AnalyticsConfig = Pick<LinkedInAdsConfig, "startDate" | "lookbackDays">;

export type AnalyticsContext = {
  readonly client: LinkedInAdsClientService;
  readonly config: AnalyticsConfig;
  readonly accounts: Accounts;
};

const Day = Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/));

const toDate = (day: string) => DateTime.makeUnsafe(day);
const format = (time: DateTime.Utc) => DateTime.formatIsoDateUtc(time);
const addDays = (day: string, days: number) => format(DateTime.add(toDate(day), { days }));
const addMonths = (day: string, months: number) => format(DateTime.add(toDate(day), { months }));
const monthStart = (day: string) => format(DateTime.startOf(toDate(day), "month"));
const monthEnd = (day: string) =>
  format(DateTime.startOf(DateTime.endOf(toDate(day), "month"), "day"));
const minDay = (a: string, b: string) => (a < b ? a : b);
const monthsBetween = (from: string, to: string) =>
  (Number(to.slice(0, 4)) - Number(from.slice(0, 4))) * 12 +
  Number(to.slice(5, 7)) -
  Number(from.slice(5, 7)) +
  1;
const daysBetween = (from: string, to: string) =>
  Math.round(Duration.toDays(DateTime.distance(toDate(from), toDate(to)))) + 1;

const dateRange = (from: string, to: string) => {
  const part = (day: string) => {
    const [year, month, date] = day.split("-").map(Number);
    return `(year:${year},month:${month},day:${date})`;
  };
  return `(start:${part(from)},end:${part(to)})`;
};

const pad = (value: number) => String(value).padStart(2, "0");

const cursorError = (cause: unknown) =>
  new ConnectorError({ message: "Invalid LinkedIn Ads report cursor", cause });

const ResponseSchema = Schema.Struct({
  elements: Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
});

/** Daily data may be kept for less than the start date asks for. */
const isTooEarly = (error: ConnectorError) =>
  error.cause instanceof ApiFailure && error.cause.code === "DATE_TOO_EARLY";

/**
 * The last day of the first half of a window. Monthly tables split on a month
 * end, so no month is read in two parts. Undefined for one day or month.
 */
const splitDay = (granularity: Granularity, from: string, to: string) => {
  if (granularity === "DAILY") {
    return from === to ? undefined : addDays(from, Math.floor(daysBetween(from, to) / 2) - 1);
  }
  const months = monthsBetween(from, to);
  return months === 1 ? undefined : monthEnd(addMonths(from, Math.floor(months / 2) - 1));
};

/** Rows of one account and one window, with every metric joined in. */
const readWindow = <Row extends object>(
  context: AnalyticsContext,
  spec: AnalyticsSpec<Row>,
  account: string,
  from: string,
  to: string,
): Effect.Effect<ReadonlyArray<Row>, ConnectorError> =>
  Effect.gen(function* () {
    const sets = yield* Effect.forEach(spec.pivotSets, (pivots) =>
      Effect.forEach(Array.chunksOf(spec.metrics, metricsPerRequest), (metrics) => {
        const pivotQuery: Query =
          pivots.length === 1
            ? [
                ["q", "analytics"],
                ["pivot", pivots[0] ?? ""],
              ]
            : [
                ["q", "statistics"],
                ["pivots", restliList(pivots)],
              ];
        return context.client
          .get(spec.name, ResponseSchema, "/adAnalytics", [
            ...pivotQuery,
            ["timeGranularity", spec.granularity],
            ["dateRange", dateRange(from, to)],
            ["accounts", restliList([accountUrn(account)])],
            ["fields", ["pivotValues", "dateRange", ...metrics].join(",")],
          ])
          .pipe(Effect.map(({ elements }) => ({ pivots, elements })));
      }),
    );

    const responses = sets.flat();
    if (responses.some(({ elements }) => elements.length >= maxRows)) {
      const middle = splitDay(spec.granularity, from, to);
      if (middle === undefined) {
        return yield* new ConnectorError({
          message: `${spec.name} has ${maxRows} rows in one ${spec.granularity === "MONTHLY" ? "month" : "day"}, LinkedIn's limit`,
        });
      }
      const first = yield* readWindow(context, spec, account, from, middle);
      const second = yield* readWindow(context, spec, account, addDays(middle, 1), to);
      return [...first, ...second];
    }

    const version = yield* DateTime.nowAsDate;
    const joined = new Map<string, Record<string, unknown>>();
    for (const { pivots, elements } of responses) {
      for (const raw of elements) {
        const element = yield* Schema.decodeUnknownEffect(ElementSchema)(raw).pipe(
          Effect.mapError(
            (cause) => new ConnectorError({ message: `Unexpected ${spec.name} row`, cause }),
          ),
        );
        const { year, month, day } = element.dateRange.start;
        const date =
          spec.granularity === "MONTHLY"
            ? `${year}-${pad(month)}-01`
            : `${year}-${pad(month)}-${pad(day)}`;
        const dimensions = spec.dimensions(pivots, element.pivotValues);
        const id = [account, ...Object.values(dimensions), date].join("|");
        const { pivotValues: _, dateRange: __, ...metrics } = raw;
        joined.set(id, {
          ...joined.get(id),
          ...metrics,
          ...dimensions,
          id,
          version,
          account: `urn:li:sponsoredAccount:${account}`,
          date,
        });
      }
    }

    const rows = yield* Effect.forEach(joined.values(), (row) =>
      Schema.decodeUnknownEffect(spec.rowSchema)(row).pipe(
        Effect.mapError(
          (cause) => new ConnectorError({ message: `Unexpected ${spec.name} row`, cause }),
        ),
      ),
    );
    return spec.enrich === undefined ? rows : yield* spec.enrich(rows);
  }).pipe(
    Effect.catchIf(isTooEarly, () =>
      Effect.logInfo(`${spec.name}: LinkedIn has no data from ${from}, skipping to ${to}`).pipe(
        Effect.as([]),
      ),
    ),
  );

/** The first day to read: the start date, or 2 years back. */
const startDay = (config: AnalyticsConfig, today: string) =>
  Option.match(config.startDate, {
    onNone: () => Effect.succeed(addMonths(today, -24)),
    onSome: (day) =>
      Schema.decodeUnknownEffect(Day)(day).pipe(
        Effect.mapError(
          (cause) =>
            new ConnectorError({ message: "LINKEDIN_ADS_START_DATE must be YYYY-MM-DD", cause }),
        ),
      ),
  });

/** Reads `from` through `to` in windows. */
const readRange = <Row extends object>(
  context: AnalyticsContext,
  spec: AnalyticsSpec<Row>,
  account: string,
  from: string,
  to: string,
) =>
  Effect.forEach(
    Array.unfold(spec.granularity === "MONTHLY" ? monthStart(from) : from, (at) => {
      if (at > to) return Option.none();
      const end = windowEnd(spec, at, to);
      return Option.some([[at, end], addDays(end, 1)] as const);
    }),
    ([start, end]) => readWindow(context, spec, account, start, end),
  ).pipe(Effect.map((rows) => rows.flat()));

const windowEnd = (
  spec: Pick<AnalyticsSpec<object>, "granularity" | "windowDays">,
  from: string,
  last: string,
) =>
  minDay(
    spec.granularity === "MONTHLY"
      ? monthEnd(addMonths(from, Math.max(1, Math.round(spec.windowDays / 30)) - 1))
      : addDays(from, spec.windowDays - 1),
    last,
  );

const PageCursorSchema = Schema.fromJsonString(
  Schema.Struct({ account: Schema.Number, from: Day }),
);

/** The last day read, per account ID. */
const ChangesCursorSchema = Schema.fromJsonString(
  Schema.Struct({ through: Schema.Record(Schema.String, Day) }),
);

// The first changes cursor is the backfill cutoff, a plain ISO time.
const ChangesCursorCodec = Schema.Union([ChangesCursorSchema, Schema.DateTimeUtcFromString]);

export const analyticsEntity = <Row extends object>(
  context: AnalyticsContext,
  spec: AnalyticsSpec<Row>,
) => ({
  name: spec.name,
  rowSchema: spec.rowSchema,
  version: "version" as const,
  check: checkFirstAccount(context.accounts, (account) =>
    Effect.gen(function* () {
      const today = format(yield* DateTime.now);
      yield* startDay(context.config, today);
      yield* readWindow(
        context,
        { ...spec, metrics: spec.metrics.slice(0, 1) },
        account,
        today,
        today,
      );
    }),
  ),
  /** One window of one account per page, from the start day to the cutoff's day. */
  backfill: Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      Effect.gen(function* () {
        const accounts = yield* context.accounts;
        const last = format(
          yield* Schema.decodeUnknownEffect(Schema.DateTimeUtcFromString)(String(cutoff)).pipe(
            Effect.mapError(cursorError),
          ),
        );
        const first = yield* startDay(context.config, last);
        const at =
          pageCursor === undefined
            ? { account: 0, from: first }
            : yield* Schema.decodeUnknownEffect(PageCursorSchema)(String(pageCursor)).pipe(
                Effect.mapError(cursorError),
              );
        const account = accounts[at.account];
        if (account === undefined) return { rows: [], hasMore: false };

        const from = spec.granularity === "MONTHLY" ? monthStart(at.from) : at.from;
        const to = windowEnd(spec, from, last);
        const rows =
          from > last ? [] : yield* readWindow(context, spec, String(account.id), from, to);
        const next =
          to < last
            ? { account: at.account, from: addDays(to, 1) }
            : at.account + 1 < accounts.length
              ? { account: at.account + 1, from: first }
              : undefined;
        if (next === undefined) return { rows, hasMore: false };

        return {
          rows,
          hasMore: true,
          nextPageCursor: yield* Schema.encodeEffect(PageCursorSchema)(next).pipe(
            Effect.mapError(cursorError),
          ),
        };
      }),
  }),
  /**
   * Reads the last `lookbackDays` through today again, since conversions come
   * in late. After downtime it also reads the days it missed, and a new
   * account reads from the start day.
   */
  changes: Fetch.changes({
    cursor: Cursor.string(),
    interval: changesInterval,
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const accounts = yield* context.accounts;
        const today = format(yield* DateTime.now);
        const decoded = yield* Schema.decodeUnknownEffect(ChangesCursorCodec)(String(cursor)).pipe(
          Effect.mapError(cursorError),
        );
        // Backfill read through the cutoff's day, which may have been partial.
        const through = DateTime.isDateTime(decoded)
          ? Object.fromEntries(accounts.map(({ id }) => [String(id), addDays(format(decoded), -1)]))
          : decoded.through;

        const start = yield* startDay(context.config, today);
        const rows = yield* Effect.forEach(accounts, ({ id }) => {
          const last = through[String(id)];
          const from =
            last === undefined
              ? start
              : minDay(addDays(last, 1), addDays(today, 1 - context.config.lookbackDays));
          return readRange(context, spec, String(id), from, today);
        });

        return {
          rows: rows.flat(),
          cursor: yield* Schema.encodeEffect(ChangesCursorSchema)({
            through: Object.fromEntries(accounts.map(({ id }) => [String(id), today])),
          }).pipe(Effect.mapError(cursorError)),
        };
      }),
  }),
});

const NamesSchema = Schema.Struct({
  elements: Schema.Array(Schema.Struct({ urn: Schema.String, name: Schema.String })),
});

// URNs per lookup, to keep the query under LinkedIn's 4 KB.
const namesBatchSize = 50;

/**
 * Names for member pivot values, such as job titles, from the targeting
 * entities lookup. Kept in memory, since they rarely change.
 */
export const makeNames = (client: LinkedInAdsClientService) => {
  const known = new Map<string, string>();
  return <Row extends { readonly value: string; readonly valueName?: string | undefined }>(
    rows: ReadonlyArray<Row>,
  ) =>
    Effect.gen(function* () {
      const missing = Array.dedupe(rows.map(({ value }) => value)).filter(
        (value) => value.startsWith("urn:") && !known.has(value),
      );
      yield* Effect.forEach(
        Array.chunksOf(missing, namesBatchSize),
        (batch) =>
          client
            .get("account_demographics_monthly", NamesSchema, "/adTargetingEntities", [
              ["q", "urns"],
              ["urns", restliList(batch.map(encodeURIComponent))],
            ])
            .pipe(
              Effect.map(({ elements }) => {
                for (const { urn, name } of elements) known.set(urn, name);
              }),
            ),
        { discard: true },
      );
      return rows.map((row) => ({ ...row, valueName: known.get(row.value) }));
    });
};
