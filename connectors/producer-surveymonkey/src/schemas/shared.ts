import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** The API leaves out or nulls fields it has no value for. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

/** IDs are strings, but a few endpoints send numbers. */
export const Id = Schema.Union([Schema.String, Schema.Number]).pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform<string, string | number>({ decode: String, encode: (id) => id }),
  ),
);

/** All times are UTC. Survey times have no offset, such as `2026-12-09T11:53:00`. */
export const Time = Schema.String.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (text) => new Date(/(Z|[+-]\d\d:?\d\d)$/i.test(text) ? text : `${text}Z`),
      encode: (date) => date.toISOString(),
    }),
  ),
);

/** Deep or free-form values, such as validation rules, kept as JSON text. */
export const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform<string | null, unknown>({
      decode: (value) => (value === null || value === undefined ? null : JSON.stringify(value)),
      encode: (text) => (text === null ? null : JSON.parse(text)),
    }),
  ),
);

/** Custom variables and fields. Values that aren't text are kept as JSON. */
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

/** The version of tables that are read in full. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);
