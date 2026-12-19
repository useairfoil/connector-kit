import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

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

/** Nested values with no fixed shape, kept as JSON text. */
export const Json = Schema.flip(Schema.fromJsonString(Schema.Json));

/** Mixpanel IDs are text, but old projects can have numbers. */
export const Id = Schema.Union([Schema.String, Schema.Number]).pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform({
      decode: (value) => String(value),
      encode: (value) => value,
    }),
  ),
);

/** Free-form properties by name. */
export const Properties = Schema.ReadonlyMap(Schema.String, Schema.String);

/** Text stays as is. Other values become JSON. */
export const toProperties = (
  record: Readonly<Record<string, Schema.Json>>,
): ReadonlyMap<string, string> =>
  new Map(
    Object.entries(record).map(([key, value]) => [
      key,
      typeof value === "string" ? value : JSON.stringify(value),
    ]),
  );

/** The version of rows that have no update time. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the row. Mixpanel gives no update time, so it is the version.",
);

export const TagSchema = Schema.Struct({
  id: field(Long, "Tag ID."),
  name: field(Schema.String, "Tag name."),
});

/** A property as a column. Values that aren't text stay only in `properties`. */
export const text = (value: Schema.Json | undefined) => (typeof value === "string" ? value : null);
