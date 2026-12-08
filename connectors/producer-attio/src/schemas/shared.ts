import { Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** Attio times, such as `2022-11-21T13:22:49.061281000Z`. */
export const Timestamp = Schema.DateFromString;

export const id = (description: string) => field(Schema.String, description);

export const createdAt = (thing: string) => field(Timestamp, `Time the ${thing} was created.`);

export const readAt = field(
  Schema.Date,
  "Time the connector read the list. All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);

export const ActorSchema = Schema.Struct({
  id: field(Schema.NullOr(Schema.String), "ID of the actor."),
  type: field(
    Schema.NullOr(Schema.String),
    "Kind of actor: `workspace-member`, `api-token`, `app` or `system`.",
  ),
});

export const actor = (description: string) => field(ActorSchema, description);

export const Json = Schema.flip(Schema.fromJsonString(Schema.Json));

export const Values = field(
  Schema.Record(Schema.String, Schema.flip(Schema.fromJsonString(Schema.Array(Schema.Json)))).pipe(
    Schema.decodeTo(
      Schema.ReadonlyMap(Schema.String, Schema.String),
      SchemaTransformation.transform<ReadonlyMap<string, string>, Readonly<Record<string, string>>>(
        {
          decode: (values) => new Map(Object.entries(values).filter(([, text]) => text !== "[]")),
          encode: (values) => Object.fromEntries(values),
        },
      ),
    ),
  ),
  "Every attribute with a value, by attribute slug. Each is the JSON of the attribute's active values, as Attio returns them.",
);
