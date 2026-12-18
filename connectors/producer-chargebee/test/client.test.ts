import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Redacted, Ref } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { ChargebeeClient } from "../src/index";
import { CustomerSchema } from "../src/schemas/customers";
import { fromApi } from "../src/schemas/shared";
import { customer } from "./fixtures";

describe("client", () => {
  it.live("reads pages with basic auth until there is no next_offset", () =>
    Effect.gen(function* () {
      const calls = yield* Ref.make<ReadonlyArray<string>>([]);
      const http = HttpClient.make((sent) =>
        Effect.gen(function* () {
          const url = new URL(sent.url);
          for (const [key, value] of sent.urlParams) url.searchParams.append(key, String(value));
          yield* Ref.update(calls, (all) => [
            ...all,
            `${sent.headers.authorization} ${url.host}${url.pathname}${url.search}`,
          ]);
          const first = !url.searchParams.has("offset");
          return HttpClientResponse.fromWeb(
            sent,
            Response.json({
              list: [{ customer, card: {} }],
              ...(first && { next_offset: '["1517505747000","230000000020"]' }),
            }),
          );
        }),
      );
      const rows = yield* ChargebeeClient.ChargebeeClient.pipe(
        Effect.flatMap((client) =>
          client.list(fromApi(CustomerSchema), "/customers", {
            key: "customer",
            params: { include_deleted: true },
          }),
        ),
        Effect.provide(
          ChargebeeClient.layer({ site: "acme-test", apiKey: Redacted.make("test_key") }).pipe(
            Layer.provide(Layer.succeed(HttpClient.HttpClient)(http)),
          ),
        ),
        Effect.provideService(Metric.MetricRegistry, new Map()),
      );

      expect(yield* Ref.get(calls)).toMatchInlineSnapshot(`
        [
          "Basic dGVzdF9rZXk6 acme-test.chargebee.com/api/v2/customers?limit=100&include_deleted=true",
          "Basic dGVzdF9rZXk6 acme-test.chargebee.com/api/v2/customers?limit=100&include_deleted=true&offset=%5B%221517505747000%22%2C%22230000000020%22%5D",
        ]
      `);
      expect(rows.map(({ id, _af_deleted, custom_fields }) => ({ id, _af_deleted, custom_fields })))
        .toMatchInlineSnapshot(`
        [
          {
            "_af_deleted": false,
            "custom_fields": Map {
              "cf_region" => "EMEA",
            },
            "id": "__test__KyVnHhSBWlC1T2cj",
          },
          {
            "_af_deleted": false,
            "custom_fields": Map {
              "cf_region" => "EMEA",
            },
            "id": "__test__KyVnHhSBWlC1T2cj",
          },
        ]
      `);
    }),
  );
});
