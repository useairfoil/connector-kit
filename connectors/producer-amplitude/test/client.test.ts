import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Option, Redacted } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { readFileSync } from "node:fs";

import { AmplitudeClient } from "../src/index";
import { EventSchema } from "../src/schemas/events";

// Two events of a real export hour, with the project ID set to a dummy value.
const exportHour = readFileSync(new URL("./__fixtures__/export-hour.zip", import.meta.url));

const exportEvents = (response: Response) =>
  AmplitudeClient.AmplitudeClient.pipe(
    Effect.flatMap((client) => client.export(EventSchema, "20261214T12")),
    Effect.provide(
      AmplitudeClient.layer({
        apiKey: "key",
        secretKey: Redacted.make("secret"),
        projectId: 1000001,
        region: "us",
        experimentManagementKey: Option.none(),
        startDate: Option.none(),
        cohortIds: Option.none(),
        groupTypes: Option.none(),
      }).pipe(
        Layer.provide(
          Layer.succeed(HttpClient.HttpClient)(
            HttpClient.make((request) =>
              Effect.succeed(HttpClientResponse.fromWeb(request, response.clone())),
            ),
          ),
        ),
      ),
    ),
    Effect.provideService(Metric.MetricRegistry, new Map()),
  );

describe("client export", () => {
  it.effect("decodes a ZIP of gzipped JSON lines", () =>
    Effect.gen(function* () {
      const [event] = yield* exportEvents(new Response(exportHour));

      expect({
        uuid: event?.uuid,
        insert_id: event?.insert_id,
        amplitude_id: event?.amplitude_id,
        event_time: event?.event_time,
        server_upload_time: event?.server_upload_time,
        groups: event?.groups,
        group_properties: event?.group_properties,
      }).toMatchInlineSnapshot(`
        {
          "amplitude_id": 1813697804739n,
          "event_time": 2026-12-10T09:49:27.375Z,
          "group_properties": Map {
            "company" => "{"Acme Demo":{}}",
          },
          "groups": Map {
            "company" => "["Acme Demo"]",
          },
          "insert_id": "demo-demo-user-2-4-14",
          "server_upload_time": 2026-12-14T12:49:32.690Z,
          "uuid": "7fcedadd-bf13-4137-a740-736a1d661d8b",
        }
      `);
    }),
  );

  it.effect("reads 404 as an hour with no events", () =>
    Effect.gen(function* () {
      expect(yield* exportEvents(new Response("", { status: 404 }))).toEqual([]);
    }),
  );
});
