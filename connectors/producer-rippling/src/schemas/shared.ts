import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** Rippling times, such as `2026-03-17T21:37:32.953000+00:00`. */
export const Timestamp = Schema.DateFromString;

/** The API leaves out or nulls fields it has no value for, or the token can't see. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

/** Values with no fixed shape, such as custom field values, kept as JSON text. */
export const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform<string | null, unknown>({
      decode: (value) => (value === null || value === undefined ? null : JSON.stringify(value)),
      encode: (text) => (text === null ? null : JSON.parse(text)),
    }),
  ),
);

// The SDK's examples show some numbers as text, though the docs show numbers.
// Either is read as a number.
export const Num = Schema.Union([Schema.Finite, Schema.FiniteFromString]).pipe(
  Schema.decodeTo(Schema.Finite),
);

export const Base = {
  id: field(Schema.String, "Rippling ID."),
  created_at: field(Timestamp, "Time the record was created."),
  updated_at: field(Timestamp, "Time the record was last updated."),
};

/** The version of tables read in full. */
export const readAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);

/** The key of tables read per parent. */
export const key = field(Schema.String, "The parent's ID and the row's ID, joined by `:`.");

// Rippling's docs show amounts both as numbers and as decimal text. Stored as
// text, so no precision is lost.
const Decimal = Schema.Union([Schema.String, Schema.Finite]).pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform({
      decode: (value) => String(value),
      encode: (value) => value,
    }),
  ),
);

export const Money = Schema.Struct({
  currency_type: field(Optional(Schema.String), "Currency code, such as `USD`."),
  value: field(Optional(Decimal), "Amount, as decimal text."),
});

export const Address = Schema.Struct({
  type: field(Optional(Schema.String), "Kind of address, such as `HOME` or `WORK`."),
  formatted: field(Optional(Schema.String), "Full address as one string."),
  street_address: field(Optional(Schema.String), "Street lines."),
  locality: field(Optional(Schema.String), "City."),
  region: field(Optional(Schema.String), "State or region."),
  postal_code: field(Optional(Schema.String), "Postal code."),
  country: field(Optional(Schema.String), "Country code."),
});
