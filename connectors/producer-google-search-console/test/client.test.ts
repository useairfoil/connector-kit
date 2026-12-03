import { describe, expect, it } from "@effect/vitest";
import { Array as Arr, Effect, Fiber, Layer, Metric, Redacted, Ref } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";
import { TestClock } from "effect/testing";

import { SearchConsoleAuth, SearchConsoleClient } from "../src/index";
import { queryResponse } from "./fixtures/responses";

type FakeResponse = { readonly status: number; readonly body: unknown };

const request = {
  day: "2026-10-19",
  type: "web",
  dimensions: ["country", "device"],
  rowLimit: 1,
  startRow: 0,
} as const;

const ok = { status: 200, body: queryResponse([["usa", "MOBILE", 12, 340, 0.035, 8.2]]) };

const apiError = (code: number, status: string, message: string, reason?: string) => ({
  status: code,
  body: { error: { code, message, status, ...(reason ? { errors: [{ reason, message }] } : {}) } },
});

const fakeAuth = Layer.succeed(SearchConsoleAuth.SearchConsoleAuth)({
  get: Effect.succeed(Redacted.make("ya29.test")),
  invalidate: Effect.void,
});

const runWith = (responses: Arr.NonEmptyReadonlyArray<FakeResponse>) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((sent) =>
      Effect.gen(function* () {
        const body =
          sent.body._tag === "Uint8Array" ? new TextDecoder().decode(sent.body.body) : "";
        const list = yield* Ref.updateAndGet(calls, (current) => [
          ...current,
          `${sent.method} ${sent.url} ${sent.headers.authorization ?? ""} ${body}`,
        ]);
        const { status, body: responseBody } =
          responses[list.length - 1] ?? Arr.lastNonEmpty(responses);
        return HttpClientResponse.fromWeb(
          sent,
          new Response(JSON.stringify(responseBody), {
            status,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    );

    const result = yield* Effect.gen(function* () {
      const client = yield* SearchConsoleClient.SearchConsoleClient;
      return yield* client.query("site_totals", request);
    }).pipe(
      Effect.match({
        onFailure: (error) => error.message,
        onSuccess: (response) => response.rows?.length ?? 0,
      }),
      Effect.provide(
        Layer.effect(SearchConsoleClient.SearchConsoleClient)(
          SearchConsoleClient.make({ siteUrl: "sc-domain:example.com" }),
        ).pipe(Layer.provide(Layer.merge(fakeAuth, Layer.succeed(HttpClient.HttpClient)(http)))),
      ),
    );

    return { result, calls: yield* Ref.get(calls) };
  }).pipe(Effect.provideService(Metric.MetricRegistry, new Map()));

describe("client", () => {
  it.live("sends one final day with the bearer token, and retries server errors", () =>
    Effect.gen(function* () {
      expect({
        ok: yield* runWith([ok]),
        retriedOnce: (yield* runWith([apiError(503, "UNAVAILABLE", "Try again"), ok])).calls.length,
        empty: (yield* runWith([{ status: 200, body: queryResponse([]) }])).result,
      }).toMatchInlineSnapshot(`
        {
          "empty": 0,
          "ok": {
            "calls": [
              "POST https://www.googleapis.com/webmasters/v3/sites/sc-domain%3Aexample.com/searchAnalytics/query Bearer ya29.test {"startDate":"2026-10-19","endDate":"2026-10-19","type":"web","dimensions":["country","device"],"dataState":"final","rowLimit":1,"startRow":0}",
            ],
            "result": 1,
          },
          "retriedOnce": 2,
        }
      `);
    }),
  );

  it.effect("waits and tries again when a quota is used up", () =>
    Effect.gen(function* () {
      const quota = apiError(
        403,
        "PERMISSION_DENIED",
        "Search Analytics load quota exceeded.",
        "quotaExceeded",
      );
      const fiber = yield* Effect.forkChild(runWith([quota, quota, ok]));
      yield* TestClock.adjust("5 minutes");
      const { result, calls } = yield* Fiber.join(fiber);
      expect({ result, calls: calls.length }).toMatchInlineSnapshot(`
        {
          "calls": 3,
          "result": 1,
        }
      `);
    }),
  );

  it.live("fails with the API message", () =>
    Effect.gen(function* () {
      expect(
        (yield* runWith([
          apiError(
            403,
            "PERMISSION_DENIED",
            "User does not have sufficient permission for site 'sc-domain:example.com'.",
            "forbidden",
          ),
        ])).result,
      ).toMatchInlineSnapshot(
        `"Search Console API returned 403 PERMISSION_DENIED for site_totals: User does not have sufficient permission for site 'sc-domain:example.com'."`,
      );
    }),
  );
});
