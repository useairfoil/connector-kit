import type { SearchType } from "../../client/client";
import type { ReportSpec } from "./spec";

import {
  type Page,
  PageSchema,
  type Query,
  QuerySchema,
  type SearchAppearance,
  SearchAppearanceSchema,
  type SiteTotal,
  SiteTotalSchema,
} from "../../schemas/reports";

const allTypes: ReadonlyArray<SearchType> = [
  "web",
  "image",
  "video",
  "news",
  "discover",
  "googleNews",
  "webMultimodal",
];

// Without page or query, the API aggregates by property, so counts are exact.
export const siteTotals: ReportSpec<SiteTotal> = {
  name: "site_totals",
  dimensions: { country: "country", device: "device" },
  types: allTypes,
  rowSchema: SiteTotalSchema,
};

// Page counts are only exact without the query dimension.
export const pages: ReportSpec<Page> = {
  name: "pages",
  dimensions: { page: "page", device: "device" },
  aggregationType: "byPage",
  types: allTypes,
  rowSchema: PageSchema,
};

// The API rejects Discover, Google News, and multimodal grouped by query.
export const queries: ReportSpec<Query> = {
  name: "queries",
  dimensions: { query: "query", page: "page", country: "country", device: "device" },
  types: ["web", "image", "video", "news"],
  rowSchema: QuerySchema,
};

// The API doesn't allow searchAppearance with any other dimension.
export const searchAppearance: ReportSpec<SearchAppearance> = {
  name: "search_appearance",
  dimensions: { search_appearance: "searchAppearance" },
  types: allTypes,
  rowSchema: SearchAppearanceSchema,
};
