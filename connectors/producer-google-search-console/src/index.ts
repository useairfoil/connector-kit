declare const __COMMIT_SHA__: string | undefined;

export const commitSha = typeof __COMMIT_SHA__ === "undefined" ? undefined : __COMMIT_SHA__;

export * as SearchConsoleAuth from "./client/auth";
export * as SearchConsoleClient from "./client/client";
export * as SearchConsoleConnector from "./connector";
export { manifest } from "./manifest";
export type { Page, Query, SearchAppearance, SiteTotal } from "./schemas/reports";
export {
  PageSchema,
  QuerySchema,
  SearchAppearanceSchema,
  SiteTotalSchema,
} from "./schemas/reports";
export type { Sitemap } from "./schemas/sitemaps";
export { SitemapSchema } from "./schemas/sitemaps";
export type { UrlInspection } from "./schemas/url-inspections";
export { UrlInspectionSchema } from "./schemas/url-inspections";
