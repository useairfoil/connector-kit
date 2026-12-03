import { Schema, SchemaTransformation } from "effect";

/** Whole numbers as Iceberg longs. The API sends counts as JSON numbers. */
export const Long = Schema.Int.pipe(
  Schema.decodeTo(
    Schema.BigInt,
    SchemaTransformation.transform({
      decode: (value) => BigInt(value),
      encode: (value) => Number(value),
    }),
  ),
);

/** int64 values the API sends as strings, such as sitemap error counts. */
export const LongFromString = Schema.BigIntFromString;

export const dimension = (description: string) =>
  Schema.String.pipe(Schema.annotateKey({ description }));

/** `version` is the read time, since report rows have no update time. */
export const common = {
  id: Schema.String.pipe(
    Schema.annotateKey({
      description: "JSON array of the site URL, date, search type, and dimension values.",
    }),
  ),
  version: Schema.Date.pipe(
    Schema.annotateKey({ description: "Time the row was read from Search Console." }),
  ),
  site_url: Schema.String.pipe(Schema.annotateKey({ description: "Search Console property." })),
  date: Schema.String.check(Schema.isPattern(/^\d{4}-\d{2}-\d{2}$/)).pipe(
    Schema.annotateKey({ description: "Day in Pacific time, as YYYY-MM-DD." }),
  ),
  search_type: dimension(
    "Search type: web, image, video, news, discover, googleNews, or webMultimodal.",
  ),
};

export const metrics = {
  clicks: Long.pipe(Schema.annotateKey({ description: "Clicks from Google to the site." })),
  impressions: Long.pipe(
    Schema.annotateKey({ description: "Times a link to the site was shown." }),
  ),
  ctr: Schema.Finite.pipe(
    Schema.annotateKey({ description: "Clicks divided by impressions, from 0 to 1." }),
  ),
  position: Schema.optional(Schema.Finite).pipe(
    Schema.annotateKey({
      description: "Average top position in results. 1 is the top. Null for Discover.",
    }),
  ),
};
