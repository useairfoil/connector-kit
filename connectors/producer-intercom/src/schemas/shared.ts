import { Effect, Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** The API leaves out or nulls fields it has no value for. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

/** IDs are strings, but some endpoints send numbers. */
export const Id = Schema.Union([Schema.String, Schema.Number]).pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform<string, string | number>({ decode: String, encode: (id) => id }),
  ),
);

/** Most times are Unix seconds. A few newer endpoints send ISO text. */
export const Time = Schema.Union([Schema.Number, Schema.String]).pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform<Date, number | string>({
      decode: (value) => new Date(typeof value === "number" ? value * 1000 : value),
      encode: (date) => Math.floor(date.getTime() / 1000),
    }),
  ),
);

/** Deep or free-form values, kept as JSON text. */
export const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform<string | null, unknown>({
      decode: (value) => (value === null || value === undefined ? null : JSON.stringify(value)),
      encode: (text) => (text === null ? null : JSON.parse(text)),
    }),
  ),
);

/** Custom attributes. Values that aren't text are kept as JSON. */
export const StringMap = Schema.Record(Schema.String, Schema.Unknown).pipe(
  Schema.decodeTo(
    Schema.ReadonlyMap(Schema.String, Schema.String),
    SchemaTransformation.transform({
      decode: (record): ReadonlyMap<string, string> =>
        new Map(
          Object.entries(record).map(([name, value]) => [
            name,
            typeof value === "string" ? value : JSON.stringify(value),
          ]),
        ),
      encode: (map) => Object.fromEntries(map),
    }),
  ),
);

/** A list of `{ type, id }` references under `key`, kept as their IDs. */
export const RefIds = (key: string) =>
  Schema.Struct({ items: Schema.Array(Schema.Struct({ id: Id })) }).pipe(
    Schema.encodeKeys({ items: key }),
    Schema.decodeTo(
      Schema.Array(Schema.String),
      SchemaTransformation.transform({
        decode: ({ items }): ReadonlyArray<string> => items.map(({ id }) => id),
        encode: (ids) => ({ items: ids.map((id) => ({ id })) }),
      }),
    ),
  );

/** The version of tables that are read in full. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);

/** Rows of records Intercom can restore send `false`. Deletes send `true`. */
export const deleted = field(
  Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
  "Whether the record was deleted.",
);

/** For records Intercom can't restore. Only deletes send it. */
export const deletedOnly = field(
  Schema.optional(Schema.Boolean),
  "`true` when the record was deleted.",
);

/** What a webhook asks a resource to do: read a record again, or delete it. */
export const WebhookTargetSchema = Schema.Struct({
  id: Schema.String,
  deleted: Schema.Boolean,
  /** The notification time. A delete uses it as its version. */
  time: Schema.Date,
});

export type WebhookTarget = typeof WebhookTargetSchema.Type;
