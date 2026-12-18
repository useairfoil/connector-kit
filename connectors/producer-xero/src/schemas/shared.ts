import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** The API leaves out fields it has no value for, and sometimes sends `null`. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

const dotNetDate = /^\/Date\((-?\d+)([+-]\d{4})?\)\/$/;

/**
 * Accounting and Payroll AU dates, such as `/Date(1439434356790+0000)/`. The
 * number is already UTC milliseconds; the offset is only a label.
 */
export const DotNetDate = Schema.String.pipe(
  Schema.check(Schema.isPattern(dotNetDate)),
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (text) => new Date(Number(dotNetDate.exec(text)?.[1])),
      encode: (date) => `/Date(${date.getTime()}+0000)/`,
    }),
  ),
);

const hasZone = /(Z|[+-]\d{2}:?\d{2})$/;

/**
 * ISO dates from Payroll UK/NZ, Projects, Assets and Files. Some have no time
 * zone, such as `2020-01-01T00:00:00`; those are UTC, not local time.
 */
export const IsoDate = Schema.String.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (text) => new Date(hasZone.test(text) || !text.includes("T") ? text : `${text}Z`),
      encode: (date) => date.toISOString(),
    }),
  ),
);

/** Free-form or deeply nested values, kept as JSON text. */
export const Json = Schema.Unknown.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform<string | null, unknown>({
      decode: (value) => (value === null || value === undefined ? null : JSON.stringify(value)),
      encode: (text) => (text === null ? null : JSON.parse(text)),
    }),
  ),
);

export const readAt = field(
  Schema.Date,
  "Time the connector read the row. It is the version, because Xero's update time misses some changes.",
);

/** The version of tables that are read in full. A row missing from the newest read was deleted. */
export const snapshotReadAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);
