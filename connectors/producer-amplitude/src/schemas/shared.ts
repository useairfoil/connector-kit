import { Effect, Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** A field the API can leave out. Missing is null. */
export const maybe = <S extends Schema.Top>(schema: S, description: string) =>
  field(
    Schema.NullOr(schema).pipe(Schema.withDecodingDefaultKey(Effect.succeed(null))),
    description,
  );

export const Long = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.BigInt,
    SchemaTransformation.transform({
      decode: (value) => BigInt(value),
      encode: (value) => Number(value),
    }),
  ),
);

/** Nested values with no fixed shape, kept as JSON text. */
export const Json = Schema.flip(Schema.fromJsonString(Schema.Json));

/** ISO 8601 text, with an offset. */
export const IsoDate = Schema.DateFromString;

/** Unix seconds, as cohorts and lookup tables give them. */
export const UnixSeconds = Schema.Number.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (seconds) => new Date(seconds * 1000),
      encode: (date) => date.getTime() / 1000,
    }),
  ),
);

/** Free-form properties by name. Text stays as is, other values become JSON. */
export const Properties = Schema.Record(Schema.String, Schema.Json).pipe(
  Schema.decodeTo(
    Schema.ReadonlyMap(Schema.String, Schema.String),
    SchemaTransformation.transform({
      decode: (record): ReadonlyMap<string, string> =>
        new Map(
          Object.entries(record).map(([key, value]) => [
            key,
            typeof value === "string" ? value : JSON.stringify(value),
          ]),
        ),
      encode: (map) => Object.fromEntries(map),
    }),
  ),
);

/** The version of rows that have no update time. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the row. Amplitude gives no update time, so it is the version.",
);
