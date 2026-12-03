/** A query response with rows of `[...keys, clicks, impressions, ctr, position]`. */
export const queryResponse = (
  rows: ReadonlyArray<readonly [...ReadonlyArray<string>, number, number, number, number]>,
) =>
  rows.length === 0
    ? { responseAggregationType: "byProperty" }
    : {
        rows: rows.map((row) => {
          const [clicks, impressions, ctr, position] = row.slice(-4);
          return { keys: row.slice(0, -4), clicks, impressions, ctr, position };
        }),
        responseAggregationType: "byProperty",
      };

export const sitemapsResponse = {
  sitemap: [
    {
      path: "https://www.example.com/sitemap.xml",
      lastSubmitted: "2026-04-02T09:12:44.103Z",
      isPending: false,
      isSitemapsIndex: true,
      type: "sitemap",
      lastDownloaded: "2026-10-18T22:40:05.371Z",
      warnings: "0",
      errors: "0",
      contents: [{ type: "web", submitted: "184", indexed: "0" }],
    },
    {
      path: "https://www.example.com/feed.xml",
      lastSubmitted: "2026-10-19T08:00:00.000Z",
      isPending: true,
      isSitemapsIndex: false,
      type: "rssFeed",
      warnings: "0",
      errors: "1",
    },
  ],
};

export const inspectResponse = (url: string) => ({
  inspectionResult: {
    inspectionResultLink: `https://search.google.com/search-console/inspect?resource_id=sc-domain:example.com&id=${encodeURIComponent(url)}`,
    indexStatusResult: {
      verdict: "PASS",
      coverageState: "Submitted and indexed",
      robotsTxtState: "ALLOWED",
      indexingState: "INDEXING_ALLOWED",
      lastCrawlTime: "2026-10-18T06:41:12Z",
      pageFetchState: "SUCCESSFUL",
      googleCanonical: url,
      userCanonical: url,
      sitemap: ["https://www.example.com/sitemap.xml"],
      referringUrls: ["https://www.example.com/"],
      crawledAs: "MOBILE",
    },
    mobileUsabilityResult: { verdict: "VERDICT_UNSPECIFIED" },
    richResultsResult: {
      verdict: "PASS",
      detectedItems: [
        {
          richResultType: "Product snippets",
          items: [
            {
              name: "Trail running shoes",
              issues: [{ issueMessage: 'Missing field "review"', severity: "WARNING" }],
            },
          ],
        },
      ],
    },
  },
});
