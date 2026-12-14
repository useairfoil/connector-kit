import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { EventSchema } from "../src/schemas/events";
import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-amplitude Iceberg schemas", () => {
  it.effect("compiles every table with its key", () =>
    Effect.gen(function* () {
      const keys = yield* Effect.forEach(Object.entries(tableSchemas), ([name, schema]) =>
        compile(name, schema).pipe(
          Effect.map(({ schema }) =>
            schema.fields
              .filter((field) => schema["identifier-field-ids"]?.includes(field.id))
              .map((field) => `${name}.${field.name}`),
          ),
        ),
      );

      expect(keys.flat()).toMatchInlineSnapshot(`
        [
          "events.uuid",
          "event_totals.id",
          "daily_usage.date",
          "daily_user_composition.id",
          "daily_session_lengths.id",
          "revenue_ltv.id",
          "annotations.id",
          "annotation_categories.id",
          "event_types.event_type",
          "event_categories.id",
          "event_properties.id",
          "user_properties.user_property",
          "group_properties.id",
          "cohorts.id",
          "cohort_members.id",
          "lookup_tables.name",
          "flags.id",
          "experiments.id",
          "holdouts.id",
          "mutex_groups.id",
          "deployments.id",
          "flag_versions.id",
          "agent_sessions.id",
        ]
      `);
    }),
  );

  it.effect("compiles events with the Iceberg types", () =>
    Effect.gen(function* () {
      const { schema } = yield* compile("events", EventSchema);

      expect(
        schema.fields.map(
          ({ name, required, type }) =>
            `${name}${required ? "" : "?"}: ${typeof type === "string" ? type : type.type}`,
        ),
      ).toMatchInlineSnapshot(`
        [
          "uuid: string",
          "event_type?: string",
          "event_time?: timestamptz",
          "server_upload_time?: timestamptz",
          "server_received_time?: timestamptz",
          "client_event_time?: timestamptz",
          "client_upload_time?: timestamptz",
          "processed_time?: timestamptz",
          "insert_id?: string",
          "user_id?: string",
          "device_id?: string",
          "amplitude_id?: long",
          "session_id?: long",
          "event_id?: long",
          "app?: long",
          "platform?: string",
          "os_name?: string",
          "os_version?: string",
          "device_type?: string",
          "device_family?: string",
          "device_brand?: string",
          "device_manufacturer?: string",
          "device_model?: string",
          "device_carrier?: string",
          "country?: string",
          "region?: string",
          "city?: string",
          "dma?: string",
          "language?: string",
          "location_lat?: double",
          "location_lng?: double",
          "ip_address?: string",
          "library?: string",
          "version_name?: string",
          "start_version?: string",
          "paying?: string",
          "user_creation_time?: timestamptz",
          "amplitude_attribution_ids?: string",
          "event_properties?: map",
          "user_properties?: map",
          "group_properties?: map",
          "groups?: map",
        ]
      `);
    }),
  );
});
