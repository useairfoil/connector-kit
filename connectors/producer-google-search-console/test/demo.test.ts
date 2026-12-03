import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { PageSchema, QuerySchema, SiteTotalSchema } from "../src/schemas/reports";
import { SitemapSchema } from "../src/schemas/sitemaps";
import { UrlInspectionSchema } from "../src/schemas/url-inspections";

const now = new Date("2026-10-01T00:00:00.000Z");

// Each row counts as a byte. Setup writes 5 sitemaps and 10 inspections, so 16
// bytes adds one chunk of 30 days.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);

  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });

  yield* Demo.run(demo, { bytes: 16, seed: 42, now, groupsPerChunk: 30 }).pipe(
    Effect.provide(layer),
  );

  return yield* Ref.get(written);
});

const rowsOf = <S extends Schema.Top>(
  written: ReadonlyArray<Ingestor.IngestOptions>,
  resource: string,
  schema: S,
) =>
  Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
    written.filter((item) => item.resource === resource).flatMap((item) => item.batch.rows),
  );

const clicksBy = (
  rows: ReadonlyArray<{
    readonly date: string;
    readonly search_type: string;
    readonly clicks: bigint;
  }>,
) => {
  const sums = new Map<string, bigint>();
  for (const row of rows) {
    const key = `${row.date} ${row.search_type}`;
    sums.set(key, (sums.get(key) ?? 0n) + row.clicks);
  }
  return sums;
};

describe("Google Search Console demo", () => {
  it.effect("writes one final day per group, with links and totals that hold", () =>
    Effect.gen(function* () {
      const written = yield* generate;

      for (const table of [...demo.setup.tables, ...demo.group.tables]) {
        const ids = written
          .filter((item) => item.resource === table.name)
          .flatMap((item) => item.batch.rows)
          .map((row) => Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }))(row).id);

        expect(ids.length, table.name).toBeGreaterThan(0);
        expect(new Set(ids).size, table.name).toBe(ids.length);
      }

      const totals = rowsOf(written, "site_totals", SiteTotalSchema);
      expect(totals[0]?.date).toBe("2026-09-28");
      expect(clicksBy(rowsOf(written, "pages", PageSchema))).toEqual(clicksBy(totals));

      const pages = new Set(rowsOf(written, "pages", PageSchema).map((row) => row.page));
      const queries = rowsOf(written, "queries", QuerySchema);
      expect(queries.filter((row) => !pages.has(row.page))).toEqual([]);
      const sitemaps = rowsOf(written, "sitemaps", SitemapSchema);
      expect(sitemaps.every((row) => row.site_url === totals[0]?.site_url)).toBe(true);

      const inspections = rowsOf(written, "url_inspections", UrlInspectionSchema);
      expect(new Set(inspections.map((row) => row.url))).toEqual(pages);
      const sitemapPaths = new Set(sitemaps.map((row) => row.path));
      expect(
        inspections
          .flatMap((row) => row.index_status_result?.sitemap ?? [])
          .filter((path) => !sitemapPaths.has(path)),
      ).toEqual([]);

      expect({ total: totals[0], query: queries[0], sitemap: sitemaps[0] }).toMatchInlineSnapshot(`
        {
          "query": {
            "clicks": 133n,
            "country": "usa",
            "ctr": 0.03399795501022495,
            "date": "2026-09-28",
            "device": "MOBILE",
            "id": "["sc-domain:acme.example.com","2026-09-28","web","acme","https://shop.acme.example.com/","usa","MOBILE"]",
            "impressions": 3912n,
            "page": "https://shop.acme.example.com/",
            "position": 1.2,
            "query": "acme",
            "search_type": "web",
            "site_url": "sc-domain:acme.example.com",
            "version": 2026-10-01T00:00:00.000Z,
          },
          "sitemap": {
            "contents": [
              {
                "submitted": 95n,
                "type": "web",
              },
            ],
            "errors": 0n,
            "id": "["sc-domain:acme.example.com","https://shop.acme.example.com/sitemap.xml"]",
            "is_pending": false,
            "is_sitemaps_index": true,
            "last_downloaded": 2026-09-30T00:00:00.000Z,
            "last_submitted": 2026-03-05T00:00:00.000Z,
            "path": "https://shop.acme.example.com/sitemap.xml",
            "site_url": "sc-domain:acme.example.com",
            "type": "sitemap",
            "version": 2026-10-01T00:00:00.000Z,
            "warnings": 1n,
          },
          "total": {
            "clicks": 526n,
            "country": "usa",
            "ctr": 0.033999095081119514,
            "date": "2026-09-28",
            "device": "MOBILE",
            "id": "["sc-domain:acme.example.com","2026-09-28","web","usa","MOBILE"]",
            "impressions": 15471n,
            "position": 10.2,
            "search_type": "web",
            "site_url": "sc-domain:acme.example.com",
            "version": 2026-10-01T00:00:00.000Z,
          },
        }
      `);
    }),
  );
});
