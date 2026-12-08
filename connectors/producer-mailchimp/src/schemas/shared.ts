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

/** Mailchimp sends `""` for a time it doesn't have. */
export const Timestamp = Schema.Union([
  Schema.Literal("").pipe(
    Schema.decodeTo(
      Schema.Null,
      SchemaTransformation.transform({ decode: () => null, encode: () => "" as const }),
    ),
  ),
  Schema.DateFromString,
]);

/** The API leaves out or nulls fields it has no value for. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

/** Deep or free-form values, such as settings and conditions, kept as JSON text. */
export const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform<string | null, unknown>({
      decode: (value) => (value === null || value === undefined ? null : JSON.stringify(value)),
      encode: (text) => (text === null ? null : JSON.parse(text)),
    }),
  ),
);

/** Merge field values by tag. Addresses are objects, kept as JSON text. */
export const MergeFields = Schema.Record(Schema.String, Schema.Unknown).pipe(
  Schema.decodeTo(
    Schema.ReadonlyMap(Schema.String, Schema.String),
    SchemaTransformation.transform({
      decode: (record): ReadonlyMap<string, string> =>
        new Map(
          Object.entries(record).map(([tag, value]) => [
            tag,
            typeof value === "string" ? value : JSON.stringify(value),
          ]),
        ),
      encode: (map) => Object.fromEntries(map),
    }),
  ),
);

export const BooleanMap = Schema.Record(Schema.String, Schema.Boolean).pipe(
  Schema.decodeTo(
    Schema.ReadonlyMap(Schema.String, Schema.Boolean),
    SchemaTransformation.transform({
      decode: (record): ReadonlyMap<string, boolean> => new Map(Object.entries(record)),
      encode: (map) => Object.fromEntries(map),
    }),
  ),
);

/** The version of tables that are read in full. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);

/** The version of report tables, which are read again only for recent campaigns. */
export const reportReadAt = field(
  Schema.Date,
  "Time the connector last read the row. Reports are read again only for campaigns sent in the last `MAILCHIMP_LOOKBACK_DAYS`, so an older time doesn't mean deleted.",
);
