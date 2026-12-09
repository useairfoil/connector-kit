import { Effect, Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** Chargebee times are Unix seconds. */
export const UnixTime = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (seconds) => new Date(seconds * 1000),
      encode: (date) => Math.floor(date.getTime() / 1000),
    }),
  ),
);

/** `resource_version` is a time in milliseconds. */
export const Millis = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (millis) => new Date(millis),
      encode: (date) => date.getTime(),
    }),
  ),
);

/** Amounts in the smallest currency unit, such as cents, stored as Iceberg longs. */
export const Long = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.BigInt,
    SchemaTransformation.transform({
      decode: (value) => BigInt(value),
      encode: (value) => Number(value),
    }),
  ),
);

/** The API leaves out fields it has no value for. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

/** Free-form values, such as `meta_data` and event content, kept as JSON text. */
export const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform<string | null, unknown>({
      decode: (value) => (value === null || value === undefined ? null : JSON.stringify(value)),
      encode: (text) => (text === null ? null : JSON.parse(text)),
    }),
  ),
);

/** The client gathers `cf_*` fields here. Values that aren't text are kept as JSON. */
export const customFields = field(
  Schema.Record(Schema.String, Schema.Unknown).pipe(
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
  ),
  "Custom fields by API name, such as `cf_region`.",
);

/**
 * The version of tables read by update time. Records not changed since
 * 2016-09-28 have no `resource_version`, so they get that date.
 */
export const version = field(
  Millis.pipe(Schema.withDecodingDefault(Effect.succeed(Date.UTC(2016, 8, 28)))),
  "Time of the last change, from Chargebee's `resource_version`. Orders the updates. Records not changed since 2016-09-28 have that date.",
);

/** Whether the record was deleted. */
export const deleted = field(
  Schema.optional(Schema.Boolean),
  "Whether it was deleted in Chargebee.",
);

/** The version of tables that are read in full. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);

/** Decodes a row from the API, where `_af_deleted` is `deleted`. */
export const fromApi = <F extends Schema.Struct.Fields & { readonly _af_deleted: typeof deleted }>(
  schema: Schema.Struct<F>,
) => schema.pipe(Schema.encodeKeys({ _af_deleted: "deleted" }));
