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
          location: `s3://warehouse/databuddy-${name}`,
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
            "custom_events": "Databuddy custom events from \`track()\` and the track API.",
            "engagement": "Databuddy engagement per page view, written when the visitor leaves the page.",
            "errors": "Databuddy JavaScript errors. Needs the Hobby plan or above.",
            "events": "Databuddy page views and tracker events, one row per event.",
            "outgoing_links": "Databuddy clicks on links to other sites.",
            "web_vitals": "Databuddy Core Web Vitals, one row per measurement.",
            "websites": "Databuddy websites the API key can read.",
          },
          "missingDocs": [],
        }
      `);
      expect(tables).toMatchInlineSnapshot(`
        {
          "custom_events": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "website_id?: string",
            "event_name?: string",
            "anonymous_id?: string",
            "session_id?: string",
            "profile_id?: string",
            "property_keys?: list<string>",
            "flag_key?: string",
            "flag_variant?: string",
            "flag_value?: string",
            "groups?: map<string, string>",
          ],
          "engagement": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "website_id?: string",
            "anonymous_id?: string",
            "session_id?: string",
            "path?: string",
            "device_type?: string",
            "browser_name?: string",
            "country?: string",
            "page_index?: double",
            "exit_type?: string",
            "time_on_page?: double",
            "active_time?: double",
            "time_to_first_interaction?: double",
            "max_scroll_depth?: double",
            "scroll_count?: double",
            "click_count?: double",
            "key_count?: double",
            "interaction_count?: double",
            "copy_count?: double",
            "rage_click_count?: double",
            "dead_click_count?: double",
            "rage_click_target?: string",
            "dead_click_target?: string",
            "form_field_count?: double",
            "form_submit_count?: double",
            "last_form_field?: string",
            "form_abandoned?: boolean",
            "error_count?: double",
          ],
          "errors": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "website_id?: string",
            "anonymous_id?: string",
            "session_id?: string",
            "path?: string",
            "error_type?: string",
            "message?: string",
            "filename?: string",
            "lineno?: double",
            "colno?: double",
            "stack?: string",
          ],
          "events": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "website_id?: string",
            "event_name?: string",
            "anonymous_id?: string",
            "session_id?: string",
            "profile_id?: string",
            "path?: string",
            "referrer?: string",
            "browser_name?: string",
            "os_name?: string",
            "device_type?: string",
            "country?: string",
            "region?: string",
            "city?: string",
            "utm_source?: string",
            "utm_medium?: string",
            "utm_campaign?: string",
            "utm_term?: string",
            "utm_content?: string",
            "time_on_page?: double",
            "scroll_depth?: double",
            "property_keys?: list<string>",
            "groups?: map<string, string>",
          ],
          "outgoing_links": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "website_id?: string",
            "anonymous_id?: string",
            "session_id?: string",
            "href?: string",
            "text?: string",
          ],
          "web_vitals": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "website_id?: string",
            "anonymous_id?: string",
            "session_id?: string",
            "path?: string",
            "metric_name?: string",
            "metric_value?: double",
          ],
          "websites": [
            "identifier: id",
            "id: string",
            "version?: timestamptz",
            "name?: string",
            "domain?: string",
            "is_public?: boolean",
            "created_at?: timestamptz",
          ],
        }
      `);
    }),
  );
});
