import type { Demo } from "@useairfoil/connector-kit";

import { clock, origin, pages, type SetupRows, siteUrl } from "./shared";

// [path, URLs submitted, warnings, page paths it lists]
const children = [
  ["/sitemap_products_1.xml", 48n, 0n, "/products/"],
  ["/sitemap_collections_1.xml", 12n, 0n, "/collections/"],
  ["/sitemap_pages_1.xml", 9n, 1n, "/"],
  ["/sitemap_blogs_1.xml", 26n, 0n, "/blog/"],
] as const;

// Rich result types by page path. Product pages miss an optional field.
const richResults: Readonly<Record<string, string>> = {
  "/products/classic-tee": "Product snippets",
  "/products/everyday-hoodie": "Product snippets",
  "/products/water-bottle": "Product snippets",
  "/products/canvas-tote": "Merchant listings",
  "/blog/how-we-source-cotton": "Breadcrumbs",
  "/blog/hoodie-size-guide": "Breadcrumbs",
};

export const setupRows = (context: Demo.DemoContext): SetupRows => {
  const { daysAgo } = clock(context);
  const base = { version: context.now, site_url: siteUrl, errors: 0n };
  const row = (path: string) => ({ id: JSON.stringify([siteUrl, path]), path });

  const sitemapFor = (path: string) => {
    const child = children.find(([, , , prefix]) => prefix !== "/" && path.startsWith(prefix));
    return `${origin}${child?.[0] ?? "/sitemap_pages_1.xml"}`;
  };

  return {
    url_inspections: pages.map(([path], index) => {
      const url = `${origin}${path}`;
      // Google crawled the thin shipping page but left it out of the index.
      const excluded = path === "/pages/shipping";
      const type = richResults[path];
      return {
        id: JSON.stringify([siteUrl, url]),
        version: context.now,
        site_url: siteUrl,
        url,
        inspection_result_link: `https://search.google.com/search-console/inspect?resource_id=${encodeURIComponent(siteUrl)}&id=${encodeURIComponent(url)}`,
        index_status_result: {
          verdict: excluded ? "NEUTRAL" : "PASS",
          coverage_state: excluded ? "Crawled - currently not indexed" : "Submitted and indexed",
          robots_txt_state: "ALLOWED",
          indexing_state: "INDEXING_ALLOWED",
          page_fetch_state: "SUCCESSFUL",
          last_crawl_time: daysAgo(1 + (index % 9)),
          crawled_as: "MOBILE",
          ...(excluded ? {} : { google_canonical: url }),
          user_canonical: url,
          sitemap: [sitemapFor(path)],
          referring_urls: path === "/" ? [] : [`${origin}/`],
        },
        ...(type === undefined
          ? {}
          : {
              rich_results_result: {
                verdict: "PASS",
                detected_items: [
                  {
                    rich_result_type: type,
                    items: [
                      {
                        name: path.split("/").at(-1) ?? path,
                        issues:
                          type === "Product snippets"
                            ? [{ issue_message: 'Missing field "review"', severity: "WARNING" }]
                            : [],
                      },
                    ],
                  },
                ],
              },
            }),
      };
    }),
    sitemaps: [
      {
        ...row(`${origin}/sitemap.xml`),
        ...base,
        type: "sitemap",
        is_pending: false,
        is_sitemaps_index: true,
        last_submitted: daysAgo(210),
        last_downloaded: daysAgo(1),
        warnings: 1n,
        contents: [{ type: "web", submitted: 95n }],
      },
      ...children.map(([path, submitted, warnings]) => ({
        ...row(`${origin}${path}`),
        ...base,
        type: "sitemap",
        is_pending: false,
        is_sitemaps_index: false,
        last_submitted: daysAgo(210),
        last_downloaded: daysAgo(2),
        warnings,
        contents: [{ type: "web", submitted }],
      })),
    ],
  };
};
