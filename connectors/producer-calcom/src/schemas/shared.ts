import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** Whole numbers stored as Iceberg longs, for IDs. A key can't be a double. */
export const Long = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.BigInt,
    SchemaTransformation.transform({
      decode: (value) => BigInt(value),
      encode: (value) => Number(value),
    }),
  ),
);

export const Timestamp = Schema.DateFromString;

/** Cal Video gives times as Unix seconds. */
export const EpochSeconds = Schema.Finite.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (seconds) => new Date(seconds * 1000),
      encode: (date) => date.getTime() / 1000,
    }),
  ),
);

/** The API leaves out or nulls fields it has no value for. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

/** Free-form or deeply nested values, such as form answers, kept as JSON text. */
export const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform<string | null, unknown>({
      decode: (value) => (value === null || value === undefined ? null : JSON.stringify(value)),
      encode: (text) => (text === null ? null : JSON.parse(text)),
    }),
  ),
);

/** The version of tables that are read in full. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);

/** The version of rows read one record at a time, which have no update time. */
export const readTime = field(
  Schema.Date,
  "Time the connector last read the row. The API has no update time, so it is the version.",
);
