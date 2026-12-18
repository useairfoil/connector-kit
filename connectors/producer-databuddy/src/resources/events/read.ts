import { ConnectorError } from "@useairfoil/connector-kit";
import { Effect, Option, Schema } from "effect";

import type { DatabuddyClientService } from "../../client/client";
import type { EventRow, EventSpec } from "./spec";

export const PositionSchema = Schema.Struct({ time: Schema.Int, id: Schema.String });

/** The last row read. Rows are read in time and row ID order. */
export type Position = Schema.Schema.Type<typeof PositionSchema>;

/** Epoch ms. `end` is excluded. */
export type Window = {
  readonly start: number;
  readonly end: number;
  readonly after?: Position | undefined;
};

const millis = (param: string) => `fromUnixTimestamp64Milli({${param}:Int64}, 'UTC')`;

const select = <Row extends EventRow>(spec: EventSpec<Row>, after: boolean) => {
  const time = spec.timeColumn;
  const website =
    spec.websiteColumn === "website_id" ? "website_id" : `${spec.websiteColumn} AS website_id`;
  // No column is a stable row ID, so the row's values make one.
  const hashed = [spec.websiteColumn, time, ...spec.columns].join(", ");
  return [
    `SELECT ${website}, toUnixTimestamp64Milli(${time}) AS version,`,
    `${[...spec.columns, ...(spec.collections ?? [])].join(", ")},`,
    `sipHash64(tuple(${hashed})) AS row_id`,
    `FROM ${spec.table}`,
    `WHERE ${time} >= ${millis("start")} AND ${time} < ${millis("end")}`,
    ...(after ? [`AND (${time}, row_id) > (${millis("afterTime")}, {afterId:UInt64})`] : []),
    `ORDER BY ${time}, row_id`,
  ].join("\n");
};

export const readPage = <Row extends EventRow>(
  client: DatabuddyClientService,
  spec: EventSpec<Row>,
  window: Window,
  limit = spec.pageSize,
): Effect.Effect<
  { readonly rows: ReadonlyArray<Row>; readonly next: Option.Option<Position> },
  ConnectorError
> =>
  Effect.gen(function* () {
    const response = yield* client.query(spec.name, {
      sql: select(spec, window.after !== undefined),
      params: {
        start: window.start,
        end: window.end,
        ...(window.after ? { afterTime: window.after.time, afterId: window.after.id } : {}),
      },
      limit,
    });
    const rows = yield* Effect.forEach(response.rows, (row) =>
      Schema.decodeUnknownEffect(spec.rowSchema)(row).pipe(
        Effect.mapError(
          (cause) =>
            new ConnectorError({ message: `Unexpected Databuddy row in ${spec.name}`, cause }),
        ),
      ),
    );
    const last = rows.at(-1);
    return {
      rows,
      next:
        response.truncated && last !== undefined
          ? Option.some({ time: last.version.getTime(), id: last.id })
          : Option.none(),
    };
  });

const FirstSchema = Schema.Struct({ first: Schema.NullOr(Schema.NumberFromString) });

/** Time of the first row in the window, so backfill skips the empty years before it. */
export const firstTime = <Row extends EventRow>(
  client: DatabuddyClientService,
  spec: EventSpec<Row>,
  window: Window,
) =>
  Effect.gen(function* () {
    const time = spec.timeColumn;
    const response = yield* client.query(spec.name, {
      sql: [
        `SELECT toUnixTimestamp64Milli(minOrNull(${time})) AS first`,
        `FROM ${spec.table}`,
        `WHERE ${time} >= ${millis("start")} AND ${time} < ${millis("end")}`,
      ].join("\n"),
      params: { start: window.start, end: window.end },
      limit: 1,
    });
    const first = yield* Schema.decodeUnknownEffect(Schema.Array(FirstSchema))(response.rows).pipe(
      Effect.mapError(
        (cause) =>
          new ConnectorError({ message: `Unexpected Databuddy row in ${spec.name}`, cause }),
      ),
    );
    return Option.fromNullishOr(first[0]?.first);
  });
