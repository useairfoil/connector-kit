import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import type { RipplingClientService } from "../src/client/client";

import { RipplingClient } from "../src/index";

/** Answers each request from `respond`, and records the URL and headers. */
const runWith = <A>(
  respond: (url: URL) => { readonly status: number; readonly body: unknown },
  use: (client: RipplingClientService) => Effect.Effect<A, unknown>,
) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((sent) =>
      Effect.gen(function* () {
        const url = new URL(sent.url);
        for (const [key, value] of sent.urlParams) url.searchParams.append(key, String(value));
        yield* Ref.update(calls, (all) => [
          ...all,
          `${url.pathname}${url.search} ${sent.headers["rippling-api-version"]} ${sent.headers.authorization}`,
        ]);
        const { status, body } = respond(url);
        return HttpClientResponse.fromWeb(
          sent,
          new Response(JSON.stringify(body), {
            status,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    );
    const result = yield* RipplingClient.RipplingClient.pipe(
      Effect.flatMap(use),
      Effect.match({
        onFailure: (error) => `error: ${String(error)}`,
        onSuccess: (value) => value,
      }),
      Effect.provide(
        RipplingClient.layer({ apiToken: Redacted.make("rippling_test") }).pipe(
          Layer.provide(Layer.succeed(HttpClient.HttpClient)(http)),
        ),
      ),
    );
    return { result, calls: yield* Ref.get(calls) };
  }).pipe(Effect.provideService(Metric.MetricRegistry, new Map()));

const Item = Schema.Struct({ id: Schema.String });

describe("client", () => {
  it.live("follows next_link and keeps our params on every page", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        (url) => ({
          status: 200,
          body: url.searchParams.has("cursor")
            ? { results: [{ id: "b" }], next_link: null }
            : {
                results: [{ id: "a" }],
                next_link: "https://rest.ripplingapis.com/workers/?cursor=c2",
              },
        }),
        (client) => client.list(Item, "/workers/", { expand: "custom_fields" }),
      );

      expect(result.calls).toMatchInlineSnapshot(`
        [
          "/workers/?limit=100&expand=custom_fields 2024-08-01 Bearer rippling_test",
          "/workers/?cursor=c2&limit=100&expand=custom_fields 2024-08-01 Bearer rippling_test",
        ]
      `);
      expect(result.result).toEqual([{ id: "a" }, { id: "b" }]);
    }),
  );

  it.live("fails with Rippling's error detail", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        () => ({ status: 403, body: { detail: "You do not have permission." } }),
        (client) => client.list(Item, "/devices/"),
      );

      expect(result.result).toMatchInlineSnapshot(
        `"error: ConnectorError: Rippling API returned 403 for /devices/: You do not have permission."`,
      );
    }),
  );

  it.live("reads a null updated_at as created_at", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        () => ({
          status: 200,
          body: {
            results: [{ id: "a", created_at: "2026-01-02T03:04:05+00:00", updated_at: null }],
            next_link: null,
          },
        }),
        (client) =>
          client.list(
            Schema.Struct({ id: Schema.String, updated_at: Schema.DateFromString }),
            "/leave-balances/",
          ),
      );

      expect(result.result).toEqual([{ id: "a", updated_at: new Date("2026-01-02T03:04:05Z") }]);
    }),
  );
});
