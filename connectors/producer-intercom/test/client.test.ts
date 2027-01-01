import { expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Option, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { IntercomClient } from "../src/index";

// Each list pages its own way. These are the shapes from the 2.18 spec.
const pages: Readonly<Record<string, ReadonlyArray<unknown>>> = {
  "/cursor": [
    { data: [{ id: "1" }], pages: { next: { starting_after: "c2" } } },
    { data: [{ id: "2" }], pages: { next: null } },
  ],
  "/numbers": [
    { data: [{ id: "1" }], pages: { page: 1, total_pages: 2 } },
    { data: [{ id: "2" }], pages: { page: 2, total_pages: 2 } },
  ],
  "/top": [
    { data: [{ id: "1" }], page: 1, total_pages: 2 },
    { data: [{ id: "2" }], page: 2, total_pages: 2 },
  ],
  "/url": [
    { data: [{ id: "1" }], pages: { next: "https://api.intercom.io/url?before=99&per_page=150" } },
    { data: [{ id: "2" }], pages: {} },
  ],
};

it.live("reads every page of each paging style", () =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((request) =>
      Effect.gen(function* () {
        const url = new URL(request.url);
        for (const [key, value] of request.urlParams) url.searchParams.set(key, String(value));
        yield* Ref.update(calls, (all) => [...all, `${url.pathname}${url.search}`]);
        const params = url.searchParams;
        const index =
          params.has("starting_after") || params.has("before") || params.get("page") === "2"
            ? 1
            : 0;
        return HttpClientResponse.fromWeb(
          request,
          new Response(JSON.stringify(pages[url.pathname]?.[index]), {
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    );
    const result = yield* IntercomClient.IntercomClient.pipe(
      Effect.flatMap((client) =>
        Effect.forEach(Object.keys(pages), (path) =>
          client.list(Schema.Struct({ id: Schema.String }), path, "data"),
        ),
      ),
      Effect.provide(
        IntercomClient.layer({
          accessToken: Redacted.make("token"),
          region: "us",
          customObjects: Option.none(),
        }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient)(http))),
      ),
      Effect.provideService(Metric.MetricRegistry, new Map()),
    );

    expect({ result, calls: yield* Ref.get(calls) }).toMatchInlineSnapshot(`
      {
        "calls": [
          "/cursor?per_page=150",
          "/cursor?per_page=150&starting_after=c2",
          "/numbers?per_page=150",
          "/numbers?per_page=150&page=2",
          "/top?per_page=150",
          "/top?per_page=150&page=2",
          "/url?per_page=150",
          "/url?per_page=150&before=99",
        ],
        "result": [
          [
            {
              "id": "1",
            },
            {
              "id": "2",
            },
          ],
          [
            {
              "id": "1",
            },
            {
              "id": "2",
            },
          ],
          [
            {
              "id": "1",
            },
            {
              "id": "2",
            },
          ],
          [
            {
              "id": "1",
            },
            {
              "id": "2",
            },
          ],
        ],
      }
    `);
  }),
);
