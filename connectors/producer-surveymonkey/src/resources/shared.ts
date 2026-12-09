import { type ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema } from "effect";
import { createHash } from "node:crypto";

import type { Params, SurveyMonkeyClientService } from "../client/client";

export const daily = Duration.days(1);

export const hash = (value: unknown) =>
  createHash("sha256")
    .update(
      JSON.stringify(value, (_, item) =>
        typeof item === "bigint" ? `${item}` : item instanceof Map ? [...item] : item,
      ),
    )
    .digest("hex");

/**
 * Lists without a time filter are read in full once a day. All rows of one
 * read share `readAt`. A list that didn't change since the last read sends
 * nothing, so the rows keep their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  check: Effect.Effect<unknown, ConnectorError>,
) {
  const sent = yield* Ref.make(Option.none<string>());
  return {
    check: Effect.asVoid(check),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: daily,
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

/** A daily snapshot of a whole list. */
export const listSnapshot = <A extends object>(
  client: SurveyMonkeyClientService,
  item: Schema.Decoder<A>,
  path: string,
  params?: Params,
) => {
  const read = client.list(item, path, params);
  return snapshot(read, read);
};

/** A daily snapshot of the rows under each parent. The check reads only the first parent. */
export const perParentSnapshot = <Parent, Row extends object>(
  parents: Effect.Effect<ReadonlyArray<Parent>, ConnectorError>,
  read: (parent: Parent) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  snapshot(
    parents.pipe(
      Effect.flatMap((ids) => Effect.forEach(ids, read)),
      Effect.map((rows) => rows.flat()),
    ),
    parents.pipe(
      Effect.flatMap(([first]) => (first === undefined ? Effect.void : Effect.asVoid(read(first)))),
    ),
  );
