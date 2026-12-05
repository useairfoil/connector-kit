import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Option, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import type { CalcomClientService } from "../src/client/client";

import { CalcomClient } from "../src/index";

/** Answers each request from `respond`, and records the URL and version header. */
const runWith = <A>(
  respond: (url: URL) => { readonly status: number; readonly body: unknown },
  use: (client: CalcomClientService) => Effect.Effect<A, unknown>,
) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((sent) =>
      Effect.gen(function* () {
        const url = new URL(sent.url);
        for (const [key, value] of sent.urlParams) url.searchParams.append(key, String(value));
        yield* Ref.update(calls, (all) => [
          ...all,
          `${url.pathname}${url.search} ${sent.headers["cal-api-version"] ?? "-"} ${sent.headers.authorization}`,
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
    const result = yield* CalcomClient.CalcomClient.pipe(
      Effect.flatMap(use),
      Effect.match({
        onFailure: (error) => `error: ${String(error)}`,
        onSuccess: (value) => value,
      }),
      Effect.provide(
        CalcomClient.layer({
          apiKey: Redacted.make("cal_test"),
          apiBaseUrl: "https://api.cal.com",
        }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient)(http))),
      ),
    );
    return { result, calls: yield* Ref.get(calls) };
  }).pipe(Effect.provideService(Metric.MetricRegistry, new Map()));

const Item = Schema.Struct({ id: Schema.Int });

describe("client", () => {
  it.live("reads offset pages until a short page", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        (url) => ({
          status: 200,
          body: {
            data: url.searchParams.get("skip") === "0" ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }],
          },
        }),
        (client) => client.list(Item, "/v2/me/ooo", { paging: { kind: "offset", size: 2 } }),
      );

      expect(result).toMatchInlineSnapshot(`
        {
          "calls": [
            "/v2/me/ooo?take=2&skip=0 - Bearer cal_test",
            "/v2/me/ooo?take=2&skip=2 - Bearer cal_test",
          ],
          "result": [
            {
              "id": 1,
            },
            {
              "id": 2,
            },
            {
              "id": 3,
            },
          ],
        }
      `);
    }),
  );

  it.live("follows the cursor until hasMore is false, with the version header", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        (url) => ({
          status: 200,
          body: url.searchParams.has("cursor")
            ? { data: [{ id: 2 }], pagination: { nextCursor: null, hasMore: false } }
            : { data: [{ id: 1 }], pagination: { nextCursor: "abc", hasMore: true } },
        }),
        (client) =>
          client.list(Item, "/v2/events", {
            version: "2026-05-01",
            paging: { kind: "cursor", size: 250 },
          }),
      );

      expect(result.calls).toMatchInlineSnapshot(`
        [
          "/v2/events?limit=250 2026-05-01 Bearer cal_test",
          "/v2/events?limit=250&cursor=abc 2026-05-01 Bearer cal_test",
        ]
      `);
      expect(result.result).toEqual([{ id: 1 }, { id: 2 }]);
    }),
  );

  it.live("gives None for a 403 only where asked, and keeps the API's message", () =>
    Effect.gen(function* () {
      const forbidden = () => ({
        status: 403,
        body: {
          status: "error",
          error: { code: "ForbiddenException", message: "Not a team admin" },
        },
      });

      const skipped = yield* runWith(forbidden, (client) =>
        client.listIfAllowed(Item, "/v2/teams/7/memberships"),
      );
      const failed = yield* runWith(forbidden, (client) =>
        client.list(Item, "/v2/teams/7/memberships"),
      );
      const notFound = yield* runWith(
        () => ({ status: 404, body: { status: "error", error: { message: "Booking not found" } } }),
        (client) => client.one(Item, "/v2/bookings/x"),
      );

      expect(skipped.result).toEqual(Option.none());
      expect([failed.result, notFound.result]).toMatchInlineSnapshot(`
        [
          "error: ConnectorError: Cal.com API returned 403 for /v2/teams/7/memberships: the key's user can't read it",
          "error: ConnectorError: Cal.com API returned 404 for /v2/bookings/x: Booking not found",
        ]
      `);
    }),
  );

  it.live("reads history pages from data.auditLogs", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        (url) => ({
          status: 200,
          body: url.searchParams.has("cursor")
            ? { data: { auditLogs: [{ id: 2 }] }, pagination: { nextCursor: null, hasMore: false } }
            : { data: { auditLogs: [{ id: 1 }] }, pagination: { nextCursor: "n", hasMore: true } },
        }),
        (client) =>
          client.list(Item, "/v2/event-types/5/history", {
            paging: { kind: "cursor", size: 50 },
            itemsIn: "auditLogs",
          }),
      );

      expect(result.result).toEqual([{ id: 1 }, { id: 2 }]);
    }),
  );
});
