import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

const text = (description: string) =>
  Schema.optional(Schema.String).pipe(Schema.annotateKey({ description }));

const IndexStatusSchema = Schema.Struct({
  verdict: text("PASS (valid), NEUTRAL (excluded), FAIL (error), or VERDICT_UNSPECIFIED."),
  coverage_state: text("Why the page is or isn't indexed, such as `Submitted and indexed`."),
  robots_txt_state: text("ALLOWED or DISALLOWED by robots.txt."),
  indexing_state: text("INDEXING_ALLOWED, or the noindex that blocks it."),
  page_fetch_state: text("Result of the last fetch, such as SUCCESSFUL or NOT_FOUND."),
  last_crawl_time: Schema.optional(Schema.DateFromString).pipe(
    Schema.annotateKey({ description: "Last crawl by Google's main crawler." }),
  ),
  crawled_as: text("Crawler used: MOBILE or DESKTOP."),
  google_canonical: text("Canonical URL Google chose. Null if not indexed."),
  user_canonical: text("Canonical URL the page declares."),
  sitemap: Schema.optional(Schema.Array(Schema.String)).pipe(
    Schema.annotateKey({ description: "Sitemaps Google knows list the URL. May be incomplete." }),
  ),
  referring_urls: Schema.optional(Schema.Array(Schema.String)).pipe(
    Schema.annotateKey({ description: "Pages that link to the URL." }),
  ),
}).pipe(
  Schema.encodeKeys({
    coverage_state: "coverageState",
    robots_txt_state: "robotsTxtState",
    indexing_state: "indexingState",
    page_fetch_state: "pageFetchState",
    last_crawl_time: "lastCrawlTime",
    crawled_as: "crawledAs",
    google_canonical: "googleCanonical",
    user_canonical: "userCanonical",
    referring_urls: "referringUrls",
  }),
);

const IssueSchema = Schema.Struct({
  issue_message: text("Problem with the item."),
  severity: text("WARNING, or ERROR, which keeps the item out of rich results."),
}).pipe(Schema.encodeKeys({ issue_message: "issueMessage" }));

const DetectedItemsSchema = Schema.Struct({
  rich_result_type: text("Rich result type, such as Product snippets or Breadcrumbs."),
  items: Schema.optional(
    Schema.Array(
      Schema.Struct({
        name: text("Name of the item on the page."),
        issues: Schema.optional(Schema.Array(IssueSchema)).pipe(
          Schema.annotateKey({ description: "Problems with the item." }),
        ),
      }),
    ),
  ).pipe(Schema.annotateKey({ description: "Items of this type on the page." })),
}).pipe(Schema.encodeKeys({ rich_result_type: "richResultType" }));

const RichResultsSchema = Schema.Struct({
  verdict: text("PASS, FAIL, or VERDICT_UNSPECIFIED for the page's rich results."),
  detected_items: Schema.optional(Schema.Array(DetectedItemsSchema)).pipe(
    Schema.annotateKey({ description: "Rich results found, by type." }),
  ),
}).pipe(Schema.encodeKeys({ detected_items: "detectedItems" }));

export const UrlInspectionSchema = Schema.Struct({
  id: Schema.String.pipe(
    Schema.annotateKey({ description: "JSON array of the site URL and page URL." }),
  ),
  version: Schema.Date.pipe(Schema.annotateKey({ description: "Time the page was inspected." })),
  site_url: Schema.String.pipe(Schema.annotateKey({ description: "Search Console property." })),
  url: Schema.String.pipe(Schema.annotateKey({ description: "Page URL that was inspected." })),
  inspection_result_link: text("Link to this inspection in Search Console."),
  index_status_result: Schema.optional(IndexStatusSchema).pipe(
    Schema.annotateKey({ description: "Index status of the version Google has." }),
  ),
  rich_results_result: Schema.optional(RichResultsSchema).pipe(
    Schema.annotateKey({ description: "Rich results Google found. Null if none." }),
  ),
})
  .pipe(
    Schema.encodeKeys({
      inspection_result_link: "inspectionResultLink",
      index_status_result: "indexStatusResult",
      rich_results_result: "richResultsResult",
    }),
  )
  .annotate({
    description:
      "Search Console index status of pages seen in Google Search in the last 28 days. Each page is inspected at most once a day.",
  })
  .pipe(Iceberg.identifier("id"));

export type UrlInspection = Schema.Schema.Type<typeof UrlInspectionSchema>;
