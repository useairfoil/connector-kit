import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import {
  PageSchema,
  QuerySchema,
  SearchAppearanceSchema,
  SiteTotalSchema,
} from "../schemas/reports";
import { SitemapSchema } from "../schemas/sitemaps";
import { UrlInspectionSchema } from "../schemas/url-inspections";
import { dayRows } from "./days";
import { setupRows } from "./setup";

export const demo = Demo.define({
  name: "producer-google-search-console",
  setup: {
    tables: [
      Demo.table({ name: "sitemaps", rowSchema: SitemapSchema, version: "version" }),
      Demo.table({ name: "url_inspections", rowSchema: UrlInspectionSchema, version: "version" }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({ name: "site_totals", rowSchema: SiteTotalSchema, version: "version" }),
      Demo.table({ name: "pages", rowSchema: PageSchema, version: "version" }),
      Demo.table({ name: "queries", rowSchema: QuerySchema, version: "version" }),
      Demo.table({
        name: "search_appearance",
        rowSchema: SearchAppearanceSchema,
        version: "version",
      }),
    ],
    rows: dayRows,
    // Search Console keeps about 16 months.
    count: 487,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
