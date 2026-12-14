import { ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema } from "effect";
import { createHash } from "node:crypto";

import type { MixpanelClientService, Params } from "../client/client";

import { type EngagePage, EngagePageSchema } from "../schemas/profiles";

export const hourly = Duration.hours(1);
export const daily = Duration.days(1);

/**
 * The first cursor is the engine's ISO start time. Later cursors are the
 * JSON state.
 */
export const decodeCursor = <S extends Schema.Codec<unknown>>(schema: S) => {
  const codec = Schema.Union([Schema.fromJsonString(schema), Schema.DateTimeUtcFromString]);
  return (cursor: string | number | Date) =>
    Schema.decodeUnknownEffect(codec)(String(cursor)).pipe(
      Effect.map((value) => (DateTime.isDateTime(value) ? Option.none() : Option.some(value))),
      Effect.mapError(
        (cause) => new ConnectorError({ message: `Invalid cursor: ${String(cursor)}`, cause }),
      ),
    );
};

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(JSON.stringify(rows, (_, value) => (typeof value === "bigint" ? `${value}` : value)))
    .digest("hex");

/**
 * Small lists are read in full. All rows of one read share `readAt`. A list
 * that didn't change since the last read sends nothing, so the rows keep
 * their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  interval: Duration.Duration,
) {
  const sent = yield* Ref.make(Option.none<string>());
  return {
    check: read.pipe(Effect.asVoid),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval,
      fetch: () =>
        Effect.gen(function* () {
          const rows = yield* read;
          const readAt = yield* DateTime.nowAsDate;
          const next = hash(rows);
          // Saved before the rows are ingested. A failed ingest parks the
          // resource until restart, which clears this, so no change is lost.
          const previous = yield* Ref.getAndSet(sent, Option.some(next));
          return {
            rows: Option.contains(previous, next) ? [] : rows.map((row) => ({ ...row, readAt })),
            cursor: yield* Cursor.nowIsoDateTime,
          };
        }),
    }),
  };
});

export const readEngage = (client: MixpanelClientService, form: Params) =>
  client.json(EngagePageSchema, { api: "query", path: "/engage", form });

const EngagePassSchema = Schema.Struct({
  pass: Schema.optional(
    Schema.Struct({
      readAt: Schema.Number,
      targets: Schema.Array(Schema.String),
      target: Schema.Int,
      page: Schema.Int,
      sessionId: Schema.optional(Schema.String),
    }),
  ),
});

type EngagePass = Schema.Schema.Type<typeof EngagePassSchema>;

const decodePass = decodeCursor(EngagePassSchema);

/**
 * Reads `/engage` once a day for each target, such as a group key or a
 * cohort, one page per fetch, so big projects don't sit in memory. Every row
 * of a pass shares `readAt`, so a row older than the newest `readAt` is gone.
 */
export const engageSnapshot = <Row extends object>(options: {
  readonly client: MixpanelClientService;
  /** What to read on this pass. Read at the start of each pass. */
  readonly targets: Effect.Effect<ReadonlyArray<string>, ConnectorError>;
  readonly form: (target: string) => Params;
  readonly toRows: (target: string, page: EngagePage, readAt: Date) => ReadonlyArray<Row>;
}) =>
  Fetch.changes({
    cursor: Cursor.string(),
    interval: daily,
    fetch: ({ cursor }) =>
      Effect.gen(function* () {
        const state = Option.flatMap(yield* decodePass(cursor), (value) =>
          Option.fromUndefinedOr(value.pass),
        );
        const pass = Option.isSome(state)
          ? state.value
          : {
              readAt: DateTime.toEpochMillis(yield* DateTime.now),
              targets: yield* options.targets,
              target: 0,
              page: 0,
            };
        const target = pass.targets[pass.target];
        if (target === undefined) return { rows: [], cursor: JSON.stringify({}) };

        const page = yield* readEngage(options.client, {
          ...options.form(target),
          page: pass.page,
          session_id: pass.sessionId,
        });
        const rows = options.toRows(target, page, new Date(pass.readAt));
        const next: EngagePass["pass"] =
          page.results.length >= page.page_size
            ? { ...pass, page: pass.page + 1, sessionId: page.session_id }
            : pass.target + 1 < pass.targets.length
              ? { readAt: pass.readAt, targets: pass.targets, target: pass.target + 1, page: 0 }
              : undefined;
        return {
          rows,
          cursor: JSON.stringify({ pass: next }),
          hasMore: next !== undefined,
        };
      }),
  });
