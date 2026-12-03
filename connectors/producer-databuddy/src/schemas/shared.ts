import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** Databuddy sends `''` for an anonymous visitor. */
export const ProfileId = Schema.String.pipe(
  Schema.decodeTo(
    Schema.NullOr(Schema.String),
    SchemaTransformation.transform({
      decode: (value) => (value === "" ? null : value),
      encode: (value) => value ?? "",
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

export const eventFields = {
  id: field(
    Schema.String,
    "sipHash64 of the website, the time, and every other column except lists and maps.",
  ),
  // ClickHouse sends 64-bit integers as strings. The SQL sends the time in ms.
  version: field(
    Schema.NumberFromString.pipe(Schema.decodeTo(Schema.DateFromMillis)),
    "Time of the row in Databuddy. Rows never change.",
  ),
  website_id: field(Schema.String, "Databuddy website ID."),
};

export const anonymousId = field(Schema.String, "Anonymous visitor ID from the tracker.");
export const sessionId = field(Schema.String, "Random ID of the visit.");
export const path = field(Schema.String, "Page path.");
