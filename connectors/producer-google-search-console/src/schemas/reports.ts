import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { common, dimension, metrics } from "./shared";

const country = dimension(
  "Country of the searcher, as a lower case ISO 3166-1 alpha-3 code, such as usa.",
);
const device = dimension("Device: DESKTOP, MOBILE, or TABLET.");
// Discover can't be split by device, so its rows leave it out.
const deviceOrDiscover = Schema.optional(Schema.String).pipe(
  Schema.annotateKey({ description: "Device: DESKTOP, MOBILE, or TABLET. Null for Discover." }),
);
const page = dimension("Page URL. In `pages`, the canonical URL.");

export const SiteTotalSchema = Schema.Struct({
  ...common,
  country,
  device: deviceOrDiscover,
  ...metrics,
})
  .annotate({
    description: "Search Console totals per day, search type, country, and device. Exact counts.",
  })
  .pipe(Iceberg.identifier("id"));

export type SiteTotal = Schema.Schema.Type<typeof SiteTotalSchema>;

export const PageSchema = Schema.Struct({
  ...common,
  page,
  device: deviceOrDiscover,
  ...metrics,
})
  .annotate({
    description:
      "Search Console results per day, search type, page, and device. At most 50,000 rows a day per type.",
  })
  .pipe(Iceberg.identifier("id"));

export type Page = Schema.Schema.Type<typeof PageSchema>;

export const QuerySchema = Schema.Struct({
  ...common,
  query: dimension("What the searcher typed. Can hold personal data."),
  page,
  country,
  device,
  ...metrics,
})
  .annotate({
    description:
      "Search Console results per day, search type, query, page, country, and device. Leaves out rare queries.",
  })
  .pipe(Iceberg.identifier("id"));

export type Query = Schema.Schema.Type<typeof QuerySchema>;

export const SearchAppearanceSchema = Schema.Struct({
  ...common,
  search_appearance: dimension("Result feature, such as VIDEO or PRODUCT_SNIPPETS."),
  ...metrics,
})
  .annotate({ description: "Search Console results per day, search type, and search appearance." })
  .pipe(Iceberg.identifier("id"));

export type SearchAppearance = Schema.Schema.Type<typeof SearchAppearanceSchema>;
