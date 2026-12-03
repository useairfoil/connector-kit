import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { LongFromString } from "./shared";

const ContentSchema = Schema.Struct({
  type: Schema.String.pipe(
    Schema.annotateKey({ description: "Content type, such as web, image, or video." }),
  ),
  submitted: LongFromString.pipe(
    Schema.annotateKey({ description: "URLs of this type in the sitemap." }),
  ),
});

export const SitemapSchema = Schema.Struct({
  id: Schema.String.pipe(
    Schema.annotateKey({ description: "JSON array of the site URL and sitemap URL." }),
  ),
  version: Schema.Date.pipe(
    Schema.annotateKey({ description: "Time the row was read from Search Console." }),
  ),
  site_url: Schema.String.pipe(Schema.annotateKey({ description: "Search Console property." })),
  path: Schema.String.pipe(Schema.annotateKey({ description: "Sitemap URL." })),
  type: Schema.optional(Schema.String).pipe(
    Schema.annotateKey({
      description:
        "Sitemap type: sitemap, rssFeed, atomFeed, urlList, patternSitemap, or notSitemap.",
    }),
  ),
  is_pending: Schema.optional(Schema.Boolean).pipe(
    Schema.annotateKey({ description: "Whether Google hasn't processed the sitemap yet." }),
  ),
  is_sitemaps_index: Schema.optional(Schema.Boolean).pipe(
    Schema.annotateKey({ description: "Whether this is a sitemap index file." }),
  ),
  last_submitted: Schema.optional(Schema.DateFromString).pipe(
    Schema.annotateKey({ description: "Time the sitemap was last submitted." }),
  ),
  last_downloaded: Schema.optional(Schema.DateFromString).pipe(
    Schema.annotateKey({ description: "Time Google last downloaded the sitemap." }),
  ),
  warnings: Schema.optional(LongFromString).pipe(
    Schema.annotateKey({ description: "Warnings about URLs in the sitemap." }),
  ),
  errors: Schema.optional(LongFromString).pipe(
    Schema.annotateKey({ description: "Errors in the sitemap itself." }),
  ),
  contents: Schema.optional(Schema.Array(ContentSchema)).pipe(
    Schema.annotateKey({ description: "URLs submitted, by content type." }),
  ),
})
  .pipe(
    Schema.encodeKeys({
      is_pending: "isPending",
      is_sitemaps_index: "isSitemapsIndex",
      last_submitted: "lastSubmitted",
      last_downloaded: "lastDownloaded",
    }),
  )
  .annotate({ description: "Sitemaps submitted to Search Console, with their status." })
  .pipe(Iceberg.identifier("id"));

export type Sitemap = Schema.Schema.Type<typeof SitemapSchema>;
