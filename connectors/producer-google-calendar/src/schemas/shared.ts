import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** Google leaves out fields that have no value. */
export const optional = <S extends Schema.Top>(schema: S, description: string) =>
  field(Schema.optional(schema), description);

/** Whole numbers stored as Iceberg longs. */
export const Long = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.BigInt,
    SchemaTransformation.transform({
      decode: (value) => BigInt(value),
      encode: (value) => Number(value),
    }),
  ),
);

export const StringMap = Schema.Record(Schema.String, Schema.String).pipe(
  Schema.decodeTo(
    Schema.ReadonlyMap(Schema.String, Schema.String),
    SchemaTransformation.transform({
      decode: (record): ReadonlyMap<string, string> => new Map(Object.entries(record)),
      encode: (map) => Object.fromEntries(map),
    }),
  ),
);

export const ReminderSchema = Schema.Struct({
  method: field(Schema.String, "How the reminder is sent: `email` or `popup`."),
  minutes: field(Schema.Int, "Minutes before the start."),
});

/** The version of rows that have no update time. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the row. Google gives no update time, so it is the version.",
);
