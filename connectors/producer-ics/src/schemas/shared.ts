import { Schema } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

export const readAt = field(
  Schema.Date,
  "Time the feed was downloaded. The same for a calendar and its events in one read.",
);
