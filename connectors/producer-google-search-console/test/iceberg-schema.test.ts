import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { tableSchemas } from "../src/tables";

type CreateRequest = Effect.Success<ReturnType<typeof Iceberg.makeCreateTableRequest>>;
type TableSchema = CreateRequest["schema"];
type IcebergType = TableSchema["fields"][number]["type"];

const tableSchema = (request: CreateRequest): TableSchema => request.schema;

const undocumented = (type: IcebergType): ReadonlyArray<string> => {
  if (typeof type === "string") return [];
  switch (type.type) {
    case "struct":
      return type.fields.flatMap((field) => [
        ...(field.doc ? [] : [field.name]),
        ...undocumented(field.type),
      ]);
    case "list":
      return undocumented(type.element);
    case "map":
      return [...undocumented(type.key), ...undocumented(type.value)];
  }
};

const describeType = (type: IcebergType): string => {
  if (typeof type === "string") return type;
  switch (type.type) {
    case "struct":
      return `struct<${type.fields.map((field) => `${field.name}${field.required ? "" : "?"}: ${describeType(field.type)}`).join(", ")}>`;
    case "list":
      return `list<${describeType(type.element)}>`;
    case "map":
      return `map<${describeType(type.key)}, ${describeType(type.value)}>`;
  }
};

describe("Iceberg schemas", () => {
  it.effect("compiles every table with documented fields", () =>
    Effect.gen(function* () {
      const comments: Record<string, string | undefined> = {};
      const missingDocs: Array<string> = [];
      const tables: Record<string, ReadonlyArray<string>> = {};
      for (const [name, schema] of Object.entries(tableSchemas)) {
        const request = yield* Iceberg.makeCreateTableRequest(schema, {
          name: "rows",
          location: `s3://warehouse/google-search-console-${name}`,
        });
        comments[name] = request.properties?.comment;

        const fields = tableSchema(request);
        missingDocs.push(...undocumented(fields).map((field) => `${name}.${field}`));
        tables[name] = [
          `identifier: ${fields.fields
            .filter((field) => fields["identifier-field-ids"]?.includes(field.id))
            .map((field) => field.name)
            .join(", ")}`,
          ...fields.fields.map(
            (field) => `${field.name}${field.required ? "" : "?"}: ${describeType(field.type)}`,
          ),
        ];
      }

      expect({ comments, missingDocs }).toMatchInlineSnapshot(`
        {
          "comments": {
            "pages": "Search Console results per day, search type, page, and device. At most 50,000 rows a day per type.",
            "queries": "Search Console results per day, search type, query, page, country, and device. Leaves out rare queries.",
            "search_appearance": "Search Console results per day, search type, and search appearance.",
            "site_totals": "Search Console totals per day, search type, country, and device. Exact counts.",
            "sitemaps": "Sitemaps submitted to Search Console, with their status.",
            "url_inspections": "Search Console index status of pages seen in Google Search in the last 28 days. Each page is inspected at most once a day.",
          },
          "missingDocs": [],
        }
      `);
      expect(tables).toMatchInlineSnapshot(`
        {
          "pages": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "site_url?: string",
            "date?: string",
            "search_type?: string",
            "page?: string",
            "device?: string",
            "clicks?: long",
            "impressions?: long",
            "ctr?: double",
            "position?: double",
          ],
          "queries": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "site_url?: string",
            "date?: string",
            "search_type?: string",
            "query?: string",
            "page?: string",
            "country?: string",
            "device?: string",
            "clicks?: long",
            "impressions?: long",
            "ctr?: double",
            "position?: double",
          ],
          "search_appearance": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "site_url?: string",
            "date?: string",
            "search_type?: string",
            "search_appearance?: string",
            "clicks?: long",
            "impressions?: long",
            "ctr?: double",
            "position?: double",
          ],
          "site_totals": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "site_url?: string",
            "date?: string",
            "search_type?: string",
            "country?: string",
            "device?: string",
            "clicks?: long",
            "impressions?: long",
            "ctr?: double",
            "position?: double",
          ],
          "sitemaps": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "site_url?: string",
            "path?: string",
            "type?: string",
            "is_pending?: boolean",
            "is_sitemaps_index?: boolean",
            "last_submitted?: timestamptz",
            "last_downloaded?: timestamptz",
            "warnings?: long",
            "errors?: long",
            "contents?: list<struct<type: string, submitted: long>>",
          ],
          "url_inspections": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "site_url?: string",
            "url?: string",
            "inspection_result_link?: string",
            "index_status_result?: struct<verdict?: string, coverage_state?: string, robots_txt_state?: string, indexing_state?: string, page_fetch_state?: string, last_crawl_time?: timestamptz, crawled_as?: string, google_canonical?: string, user_canonical?: string, sitemap?: list<string>, referring_urls?: list<string>>",
            "rich_results_result?: struct<verdict?: string, detected_items?: list<struct<rich_result_type?: string, items?: list<struct<name?: string, issues?: list<struct<issue_message?: string, severity?: string>>>>>>>",
          ],
        }
      `);
    }),
  );
});
