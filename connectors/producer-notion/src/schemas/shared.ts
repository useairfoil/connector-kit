import { Effect, Schema, SchemaTransformation } from "effect";

export const field = <S extends Schema.Top>(schema: S, description: string) =>
  schema.pipe(Schema.annotateKey({ description }));

/** The API leaves out or nulls fields it has no value for. */
export const Optional = <S extends Schema.Top>(schema: S) => Schema.optional(Schema.NullOr(schema));

export const Time = Schema.DateFromString;

/** Deep or free-form values, kept as JSON text. */
export const Json = Schema.flip(Schema.fromJsonString(Schema.Json));

/** An object of named values, each kept as JSON text. */
export const JsonMap = Schema.Record(Schema.String, Schema.Unknown).pipe(
  Schema.decodeTo(
    Schema.ReadonlyMap(Schema.String, Schema.String),
    SchemaTransformation.transform({
      decode: (record): ReadonlyMap<string, string> =>
        new Map(Object.entries(record).map(([name, value]) => [name, JSON.stringify(value)])),
      encode: (map) =>
        Object.fromEntries([...map].map(([name, value]) => [name, JSON.parse(value)])),
    }),
  ),
);

/** A user reference, `{ object: "user", id }`, kept as its ID. */
export const UserId = Schema.Struct({ id: Schema.String }).pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform({ decode: ({ id }) => id, encode: (id) => ({ id }) }),
  ),
);

/** Rich text, kept as its plain text. */
export const PlainText = Schema.Array(Schema.Struct({ plain_text: Schema.String })).pipe(
  Schema.decodeTo(
    Schema.String,
    SchemaTransformation.transform({
      decode: (parts) => parts.map(({ plain_text }) => plain_text).join(""),
      encode: (plain_text) => [{ plain_text }],
    }),
  ),
);

/** Where a page, block, database or data source sits. `type` names the ID that is set. */
export const Parent = Schema.Struct({
  type: field(
    Schema.String,
    "`page_id`, `data_source_id`, `database_id`, `block_id`, `agent_id` or `workspace`.",
  ),
  page_id: field(Optional(Schema.String), "Parent page in `pages`."),
  data_source_id: field(Optional(Schema.String), "Parent data source in `data_sources`."),
  database_id: field(Optional(Schema.String), "Parent database in `databases`."),
  block_id: field(Optional(Schema.String), "Parent block in `blocks`."),
  agent_id: field(Optional(Schema.String), "Parent agent in `agents`."),
});

/** Created and edited times and users. Notion rounds the times down to the minute. */
export const editFields = {
  created_time: field(Time, "Created. Rounded down to the minute."),
  created_by_id: field(Optional(UserId), "User in `users` who created it."),
  last_edited_time: field(Time, "Last edited. Rounded down to the minute."),
  last_edited_by_id: field(Optional(UserId), "User in `users` who last edited it."),
};

export const editKeys = { created_by_id: "created_by", last_edited_by_id: "last_edited_by" };

/** The version of every table. Notion times are rounded to the minute, so they can't order edits. */
export const readAt = (rule: string) =>
  field(Schema.Date, `Time the connector read the row. ${rule}`);

export const snapshotReadAt = readAt(
  "All rows of one read share it. A row with an older `readAt` than the newest in the table was deleted.",
);

/** Trash can be undone, so rows send `false` and trashed rows `true`. */
export const deleted = field(
  Schema.Boolean.pipe(Schema.withDecodingDefaultKey(Effect.succeed(false))),
  "Whether it is in the trash or gone.",
);
