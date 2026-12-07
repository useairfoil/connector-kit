import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import type { DeelClientService } from "../src/client/client";

import { DeelClient } from "../src/index";

/** Answers each request from `respond`, and records the URL and version header. */
const runWith = <A>(
  respond: (url: URL) => { readonly status: number; readonly body: unknown },
  use: (client: DeelClientService) => Effect.Effect<A, unknown>,
) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((sent) =>
      Effect.gen(function* () {
        const url = new URL(sent.url);
        for (const [key, value] of sent.urlParams) url.searchParams.append(key, String(value));
        yield* Ref.update(calls, (all) => [
          ...all,
          `${url.pathname}${url.search} ${sent.headers["x-version"]} ${sent.headers.authorization}`,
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
    const result = yield* DeelClient.DeelClient.pipe(
      Effect.flatMap(use),
      Effect.match({
        onFailure: (error) => `error: ${String(error)}`,
        onSuccess: (value) => value,
      }),
      Effect.provide(
        DeelClient.layer({
          apiToken: Redacted.make("deel_test"),
          apiBaseUrl: "https://api.letsdeel.com/rest",
        }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient)(http))),
      ),
    );
    return { result, calls: yield* Ref.get(calls) };
  }).pipe(Effect.provideService(Metric.MetricRegistry, new Map()));

const Item = Schema.Struct({ id: Schema.Int });

describe("client", () => {
  it.live("reads offset pages until the total, with the default version", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        (url) => ({
          status: 200,
          body: {
            data: url.searchParams.get("offset") === "0" ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }],
            page: { total_rows: 3 },
          },
        }),
        (client) => client.list(Item, "/people", { paging: { kind: "offset", size: 2 } }),
      );

      expect(result.calls).toMatchInlineSnapshot(`
        [
          "/rest/people?limit=2&offset=0 2026-01-01 Bearer deel_test",
          "/rest/people?limit=2&offset=2 2026-01-01 Bearer deel_test",
        ]
      `);
      expect(result.result).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
    }),
  );

  it.live("follows the cursor in its own parameter until has_more is false", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        (url) => ({
          status: 200,
          body: url.searchParams.has("after_cursor")
            ? { data: [{ id: 2 }], page: { cursor: "c2" }, has_more: false }
            : { data: [{ id: 1 }], page: { cursor: "c1" } },
        }),
        (client) =>
          client.list(Item, "/contracts", {
            paging: { kind: "cursor", param: "after_cursor", size: 50 },
          }),
      );

      expect(result.calls).toMatchInlineSnapshot(`
        [
          "/rest/contracts?limit=50 2026-01-01 Bearer deel_test",
          "/rest/contracts?limit=50&after_cursor=c1 2026-01-01 Bearer deel_test",
        ]
      `);
      expect(result.result).toEqual([{ id: 1 }, { id: 2 }]);
    }),
  );

  it.live("follows pagination.nextCursor until pagination.hasMore is false", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        (url) => ({
          status: 200,
          body: url.searchParams.has("cursor")
            ? { data: [{ id: 2 }], pagination: { nextCursor: "c2", hasMore: false } }
            : { data: [{ id: 1 }], pagination: { nextCursor: "c1", hasMore: true } },
        }),
        (client) => client.list(Item, "/payroll-groups", { paging: { kind: "cursor", size: 15 } }),
      );

      expect(result.calls).toMatchInlineSnapshot(`
        [
          "/rest/payroll-groups?limit=15 2026-01-01 Bearer deel_test",
          "/rest/payroll-groups?limit=15&cursor=c1 2026-01-01 Bearer deel_test",
        ]
      `);
      expect(result.result).toEqual([{ id: 1 }, { id: 2 }]);
    }),
  );

  it.live("stops when the list sends back the cursor it was given", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        () => ({ status: 200, body: { data: [{ id: 1 }], has_more: true, next_cursor: "c1" } }),
        (client) =>
          client.list(Item, "/refund-statements/r1/breakdown", { paging: { kind: "cursor" } }),
      );

      expect(result.calls).toMatchInlineSnapshot(`
        [
          "/rest/refund-statements/r1/breakdown 2026-01-01 Bearer deel_test",
          "/rest/refund-statements/r1/breakdown?cursor=c1 2026-01-01 Bearer deel_test",
        ]
      `);
      expect(result.result).toEqual([{ id: 1 }, { id: 1 }]);
    }),
  );

  it.live("reads rows from data.rows with the endpoint's version", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        () => ({ status: 200, body: { data: { rows: [{ id: 1 }] } } }),
        (client) =>
          client.list(Item, "/payments", {
            version: "2026-07-06",
            itemsIn: "data.rows",
            paging: { kind: "cursor" },
          }),
      );

      expect(result).toMatchInlineSnapshot(`
        {
          "calls": [
            "/rest/payments 2026-07-06 Bearer deel_test",
          ],
          "result": [
            {
              "id": 1,
            },
          ],
        }
      `);
    }),
  );

  it.live(
    "gives no rows for a 404 only where asked, and keeps Deel's message on other errors",
    () =>
      Effect.gen(function* () {
        const missing = () => ({
          status: 404,
          body: { errors: [{ message: "Contract not found" }] },
        });

        const skipped = yield* runWith(missing, (client) =>
          client.listIfFound(Item, "/contracts/x/milestones"),
        );
        const failed = yield* runWith(missing, (client) => client.list(Item, "/contracts/x"));
        const forbidden = yield* runWith(
          () => ({ status: 403, body: { errors: [{ message: "Missing scope: invoices:read" }] } }),
          (client) => client.list(Item, "/invoices"),
        );

        expect(skipped.result).toEqual([]);
        expect([failed.result, forbidden.result]).toMatchInlineSnapshot(`
        [
          "error: ConnectorError: Deel API returned 404 for /contracts/x",
          "error: ConnectorError: Deel API returned 403 for /invoices: Missing scope: invoices:read",
        ]
      `);
      }),
  );
});
