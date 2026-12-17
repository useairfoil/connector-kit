import { Schema, SchemaTransformation } from "effect";

/** Epoch milliseconds, as LinkedIn sends times. */
const Millis = Schema.Number.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (millis) => new Date(millis),
      encode: (date) => date.getTime(),
    }),
  ),
);

/** Whole numbers, as an Iceberg long. */
const Long = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.BigInt,
    SchemaTransformation.transform({
      decode: (value) => BigInt(value),
      encode: (value) => Number(value),
    }),
  ),
);

/** Nested shapes too deep or varied for columns, kept as JSON. */
const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform({
      decode: (value) => JSON.stringify(value),
      encode: (text): unknown => JSON.parse(text),
    }),
  ),
);

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

export const text = (description: string) => field(Schema.optional(Schema.String), description);

export const flag = (description: string) => field(Schema.optional(Schema.Boolean), description);

export const texts = (description: string) =>
  field(Schema.optional(Schema.Array(Schema.String)), description);

export const time = (description: string) => field(Schema.optional(Millis), description);

export const long = (description: string) => field(Schema.optional(Long), description);

export const json = (description: string) => field(Schema.optional(Json), description);

/** `{ amount, currencyCode }`, with the amount as a decimal string. */
export const money = (description: string) =>
  field(
    Schema.optional(
      Schema.Struct({
        amount: field(Schema.String, "Amount, as a decimal string."),
        currencyCode: field(Schema.String, "Currency, such as USD."),
      }),
    ),
    description,
  );

/** `changeAuditStamps`, without the actors. */
export const auditStamps = field(
  Schema.optional(
    Schema.Struct({
      created: field(Schema.Struct({ time: field(Millis, "Time.") }), "Creation."),
      lastModified: field(Schema.Struct({ time: field(Millis, "Time.") }), "Last change."),
    }),
  ),
  "When it was created and last changed.",
);

/** `version` is the read time. See AGENTS.md. */
export const version = field(Schema.Date, "Time the row was read from LinkedIn.");

export const urn = (kind: string, id: string | number) => `urn:li:${kind}:${id}`;
