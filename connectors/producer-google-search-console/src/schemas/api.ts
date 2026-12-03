import { Schema } from "effect";

/** `POST sites/{siteUrl}/searchAnalytics/query`. `rows` is left out when nothing matched. */
export const QueryResponseSchema = Schema.Struct({
  rows: Schema.optional(
    Schema.Array(
      Schema.Struct({
        // In request order. Left out when there are no dimensions.
        keys: Schema.optional(Schema.Array(Schema.String)),
        clicks: Schema.Finite,
        impressions: Schema.Finite,
        ctr: Schema.Finite,
        // Left out with no impressions, and for Discover.
        position: Schema.optional(Schema.Finite),
      }),
    ),
  ),
  responseAggregationType: Schema.optional(Schema.String),
});

export type QueryResponse = Schema.Schema.Type<typeof QueryResponseSchema>;

export const SitemapEntrySchema = Schema.StructWithRest(Schema.Struct({ path: Schema.String }), [
  Schema.Record(Schema.String, Schema.Unknown),
]);

export type SitemapEntry = Schema.Schema.Type<typeof SitemapEntrySchema>;

/** `GET sites/{siteUrl}/sitemaps`. `sitemap` is left out when there are none. */
export const SitemapsResponseSchema = Schema.Struct({
  sitemap: Schema.optional(Schema.Array(SitemapEntrySchema)),
});

/** `POST urlInspection/index:inspect`. */
export const InspectResponseSchema = Schema.Struct({
  inspectionResult: Schema.Record(Schema.String, Schema.Unknown),
});

export const ErrorBodySchema = Schema.Struct({
  error: Schema.Struct({
    code: Schema.optional(Schema.Int),
    message: Schema.optional(Schema.String),
    status: Schema.optional(Schema.String),
    // The v3 API also lists reasons, such as `quotaExceeded`.
    errors: Schema.optional(
      Schema.Array(Schema.Struct({ reason: Schema.optional(Schema.String) })),
    ),
  }),
});
