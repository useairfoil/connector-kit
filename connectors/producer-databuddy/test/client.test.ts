import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Fiber, Layer, Metric, Redacted, Ref } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { TestClock } from "effect/testing";

import { DatabuddyClient } from "../src/index";
import { sqlResponse, websiteId, websitesResponse } from "./fixtures/responses";

type FakeResponse = {
  readonly status: number;
  readonly body: unknown;
  readonly headers?: Record<string, string>;
};

const request = {
  sql: "SELECT 1",
  params: { start: 0 },
  limit: 1,
};

const websites = { status: 200, body: websitesResponse };
const ok = { status: 200, body: sqlResponse([{ one: 1 }]) };

const runWith = (responses: Arr.NonEmptyReadonlyArray<FakeResponse>) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((sent) =>
      Effect.gen(function* () {
        const body =
          sent.body._tag === "Uint8Array" ? new TextDecoder().decode(sent.body.body) : "";
        const list = yield* Ref.updateAndGet(calls, (current) => [
          ...current,
          `${sent.method} ${sent.url} ${sent.headers["x-api-key"] ?? ""} ${body}`.trim(),
        ]);
        const response = responses[list.length - 1] ?? Arr.lastNonEmpty(responses);
        return HttpClientResponse.fromWeb(
          sent,
          new Response(JSON.stringify(response.body), {
            status: response.status,
            headers: { "content-type": "application/json", ...response.headers },
          }),
        );
      }),
    );

    const result = yield* Effect.gen(function* () {
      const client = yield* DatabuddyClient.DatabuddyClient;
      return yield* client.query("events", request);
    }).pipe(
      Effect.match({
        onFailure: (error) => error.message,
        onSuccess: (response) => response.rows.length,
      }),
      Effect.provide(
        DatabuddyClient.layer({ apiKey: Redacted.make("dbdy_test") }).pipe(
          Layer.provide(Layer.succeed(HttpClient.HttpClient)(http)),
        ),
      ),
    );

    return { result, calls: yield* Ref.get(calls) };
  }).pipe(Effect.provideService(Metric.MetricRegistry, new Map()));

describe("client", () => {
  it.live("lists the websites, then queries them with the API key", () =>
    Effect.gen(function* () {
      expect(yield* runWith([websites, ok])).toMatchInlineSnapshot(`
        {
          "calls": [
            "GET https://api.databuddy.cc/v1/query/websites dbdy_test",
            "POST https://api.databuddy.cc/sql/query dbdy_test {"websiteIds":["6f1c2a9e-3b7d-4e58-9a0c-2d4f8b1e7c35"],"sql":"SELECT 1","params":{"start":0},"limit":1}",
          ],
          "result": 1,
        }
      `);
    }),
  );

  it.effect("retries when the organization's previous query still runs", () =>
    Effect.gen(function* () {
      const busy = {
        status: 503,
        body: { defined: false, code: "SERVICE_UNAVAILABLE", status: 503, message: "Busy" },
        headers: { "retry-after": "5" },
      };
      const fiber = yield* Effect.forkChild(runWith([websites, busy, ok]));
      yield* TestClock.adjust("5 seconds");
      const { result, calls } = yield* Fiber.join(fiber);
      expect({ result, calls: calls.length }).toMatchInlineSnapshot(`
        {
          "calls": 3,
          "result": 1,
        }
      `);
    }),
  );

  it.live("fails with Databuddy's code and message", () =>
    Effect.gen(function* () {
      const unavailable = {
        status: 402,
        body: {
          defined: true,
          code: "FEATURE_UNAVAILABLE",
          status: 402,
          message: "Error tracking is not included in your plan.",
        },
      };
      expect((yield* runWith([websites, unavailable])).result).toMatchInlineSnapshot(
        `"Databuddy API returned 402 FEATURE_UNAVAILABLE for events: Error tracking is not included in your plan."`,
      );
    }),
  );

  it.live("fails when the key reads more websites than one query takes", () =>
    Effect.gen(function* () {
      const many = {
        status: 200,
        body: {
          success: true,
          websites: Array.from({ length: 51 }, (_, index) => ({
            ...websitesResponse.websites[0],
            id: `${websiteId}-${index}`,
          })),
        },
      };
      expect((yield* runWith([many])).result).toMatchInlineSnapshot(
        `"The Databuddy API key reads 51 websites, and one query takes at most 50. Limit the key to fewer websites."`,
      );
    }),
  );
});
