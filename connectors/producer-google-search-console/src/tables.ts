import type { Schema } from "effect";

import {
  PageSchema,
  QuerySchema,
  SearchAppearanceSchema,
  SiteTotalSchema,
} from "./schemas/reports";
import { SitemapSchema } from "./schemas/sitemaps";
import { UrlInspectionSchema } from "./schemas/url-inspections";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  site_totals: SiteTotalSchema,
  pages: PageSchema,
  queries: QuerySchema,
  search_appearance: SearchAppearanceSchema,
  sitemaps: SitemapSchema,
  url_inspections: UrlInspectionSchema,
};
