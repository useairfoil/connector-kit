import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import type { MailchimpClientService } from "../src/client/client";

import { MailchimpClient } from "../src/index";

/** Answers each request from `respond`, and records the URL. */
const runWith = <A extends ReadonlyArray<unknown>>(
  apiKey: string,
  respond: (url: URL) => { readonly status: number; readonly body: unknown },
  use: (client: MailchimpClientService) => Effect.Effect<A, unknown>,
) =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((sent) =>
      Effect.gen(function* () {
        const url = new URL(sent.url);
        for (const [key, value] of sent.urlParams) url.searchParams.append(key, String(value));
        yield* Ref.update(calls, (all) => [...all, `${url.host}${url.pathname}${url.search}`]);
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
    const result = yield* MailchimpClient.MailchimpClient.pipe(
      Effect.flatMap(use),
      Effect.match({
        onFailure: (error) => `error: ${String(error)}`,
        onSuccess: (value) => value.length,
      }),
      Effect.provide(
        MailchimpClient.layer({ apiKey: Redacted.make(apiKey) }).pipe(
          Layer.provide(Layer.succeed(HttpClient.HttpClient)(http)),
        ),
      ),
    );
    return { result, calls: yield* Ref.get(calls) };
  }).pipe(Effect.provideService(Metric.MetricRegistry, new Map()));

const Item = Schema.Struct({ id: Schema.String });
const items = (count: number) => Array.from({ length: count }, (_, id) => ({ id: `${id}` }));

describe("client", () => {
  it.live("reads pages from the key's data center until a short page", () =>
    Effect.gen(function* () {
      const result = yield* runWith(
        "key-us7",
        (url) => ({
          status: 200,
          body: { lists: items(url.searchParams.get("offset") === "0" ? 1000 : 2) },
        }),
        (client) => client.list(Item, "/lists", { items: "lists" }),
      );

      expect(result).toMatchInlineSnapshot(`
        {
          "calls": [
            "us7.api.mailchimp.com/3.0/lists?count=1000&exclude_fields=_links%2Clists._links&offset=0",
            "us7.api.mailchimp.com/3.0/lists?count=1000&exclude_fields=_links%2Clists._links&offset=1000",
          ],
          "result": 1002,
        }
      `);
    }),
  );
});
