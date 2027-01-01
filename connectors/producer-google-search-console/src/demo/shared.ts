import type { Demo } from "@useairfoil/connector-kit";

import { Duration } from "effect";

import type { Page, Query, SearchAppearance, SiteTotal } from "../schemas/reports";
import type { Sitemap } from "../schemas/sitemaps";
import type { UrlInspection } from "../schemas/url-inspections";

export const day = Duration.toMillis(Duration.days(1));
export const siteUrl = "sc-domain:acme.example.com";
export const origin = "https://shop.acme.example.com";
// Days are final about 3 days late.
export const finalLagDays = 3;

export const clock = ({ now }: Demo.DemoContext) => ({
  daysAgo: (days: number) => new Date(now.getTime() - days * day),
});

// [path, share of clicks]
export const pages = [
  ["/", 28],
  ["/collections/new", 12],
  ["/collections/sale", 11],
  ["/products/classic-tee", 10],
  ["/products/everyday-hoodie", 9],
  ["/products/water-bottle", 7],
  ["/products/canvas-tote", 5],
  ["/blog/how-we-source-cotton", 8],
  ["/blog/hoodie-size-guide", 6],
  ["/pages/shipping", 4],
] as const;

// [query, page path, share of clicks, average position]. Queries point to pages in `pages`.
export const queries = [
  ["acme", "/", 22, 1.1],
  ["acme shop", "/", 9, 1.3],
  ["acme sale", "/collections/sale", 8, 1.6],
  ["organic cotton t shirt", "/products/classic-tee", 9, 7.9],
  ["classic tee", "/products/classic-tee", 5, 5.4],
  ["heavyweight hoodie", "/products/everyday-hoodie", 8, 8.6],
  ["hoodie size guide", "/blog/hoodie-size-guide", 6, 4.2],
  ["insulated water bottle", "/products/water-bottle", 7, 11.3],
  ["canvas tote bag", "/products/canvas-tote", 5, 9.7],
  ["how is cotton sourced", "/blog/how-we-source-cotton", 6, 6.1],
  ["new arrivals clothing", "/collections/new", 7, 14.8],
  ["acme shipping time", "/pages/shipping", 4, 2.2],
] as const;

// [ISO 3166-1 alpha-3, share]
export const countries = [
  ["usa", 52],
  ["gbr", 13],
  ["can", 10],
  ["deu", 8],
  ["aus", 7],
  ["ind", 10],
] as const;

// [device, share of clicks, average position]
export const devices = [
  ["MOBILE", 58, 9.4],
  ["DESKTOP", 37, 7.8],
  ["TABLET", 5, 10.6],
] as const;

// [search type, clicks on a weekday, CTR]. Queries are only read for web and image.
export const searchTypes = [
  ["web", 1800, 0.034],
  ["image", 160, 0.008],
  ["discover", 240, 0.051],
] as const;

// [search appearance, share of web clicks]
export const appearances = [
  ["PRODUCT_SNIPPETS", 21],
  ["MERCHANT_LISTINGS", 17],
  ["REVIEW_SNIPPET", 9],
  ["VIDEO", 3],
] as const;

export const split = (total: number, weights: ReadonlyArray<number>) => {
  const sum = weights.reduce((a, b) => a + b, 0);
  const parts = weights.map((weight) => Math.floor((total * weight) / sum));
  parts[0] = (parts[0] ?? 0) + total - parts.reduce((a, b) => a + b, 0);

  return parts;
};

export type SetupRows = {
  readonly sitemaps: Array<Sitemap>;
  readonly url_inspections: Array<UrlInspection>;
};

export type Rows = {
  readonly site_totals: Array<SiteTotal>;
  readonly pages: Array<Page>;
  readonly queries: Array<Query>;
  readonly search_appearance: Array<SearchAppearance>;
};
