import { Schema } from "effect";

export const WebsiteEntrySchema = Schema.StructWithRest(Schema.Struct({ id: Schema.String }), [
  Schema.Record(Schema.String, Schema.Unknown),
]);

export type WebsiteEntry = Schema.Schema.Type<typeof WebsiteEntrySchema>;

/** `GET /v1/query/websites`. */
export const WebsitesResponseSchema = Schema.Struct({
  websites: Schema.Array(WebsiteEntrySchema),
});

/** `POST /sql/query`. `truncated` is true when the query had more rows than `limit`. */
export const SqlResponseSchema = Schema.Struct({
  rows: Schema.Array(Schema.Record(Schema.String, Schema.Unknown)),
  truncated: Schema.Boolean,
});

export type SqlResponse = Schema.Schema.Type<typeof SqlResponseSchema>;

/** SQL errors have `message`. Query API errors have `error`. */
export const ErrorBodySchema = Schema.Struct({
  code: Schema.optional(Schema.String),
  message: Schema.optional(Schema.String),
  error: Schema.optional(Schema.String),
});
