import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { LinkedInAdsClient } from "../src/index";

type Answer = (url: string, call: number) => { readonly status: number; readonly body: unknown };

/** Runs `use` against a fake LinkedIn, and returns what was sent. */
const runWith = <A>(
  answer: Answer,
  use: (client: LinkedInAdsClient.LinkedInAdsClientService) => Effect.Effect<A, unknown>,
) =>
  Effect.gen(function* () {
    const sent = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((request) =>
      Effect.gen(function* () {
        const calls = yield* Ref.updateAndGet(sent, (current) => [
          ...current,
          `${request.method} ${request.url} ${request.headers.authorization ?? ""} ${request.headers["linkedin-version"] ?? ""}`,
        ]);
        const { status, body } = answer(request.url, calls.length);
        return HttpClientResponse.fromWeb(
          request,
          new Response(JSON.stringify(body), {
            status,
            headers: { "content-type": "application/json" },
          }),
        );
      }),
    );
    const result = yield* LinkedInAdsClient.LinkedInAdsClient.pipe(
      Effect.flatMap(use),
      Effect.provide(
        LinkedInAdsClient.layer({
          clientId: "client",
          clientSecret: Redacted.make("secret"),
          refreshToken: Redacted.make("refresh"),
        }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient)(http))),
      ),
    );
    return { result, sent: yield* Ref.get(sent) };
  });

const token = { status: 200, body: { access_token: "token", expires_in: 5_184_000 } };
const Item = Schema.Struct({ id: Schema.Number });

describe("client", () => {
  it.effect("pages with a token, keeps Rest.li syntax raw, and sends the version", () =>
    Effect.gen(function* () {
      const { result, sent } = yield* runWith(
        (url) =>
          url.includes("accessToken")
            ? token
            : url.includes("pageToken")
              ? { status: 200, body: { elements: [{ id: 2 }], metadata: {} } }
              : {
                  status: 200,
                  body: { elements: [{ id: 1 }], metadata: { nextPageToken: "a b" } },
                },
        (client) =>
          client.list(
            "campaigns",
            Item,
            "/adAccounts/1/adCampaigns",
            [["search", "(status:(values:List(ACTIVE)))"]],
            { paging: "token", pageSize: 1000 },
          ),
      );
      expect(result).toEqual([{ id: 1 }, { id: 2 }]);
      expect(sent).toMatchInlineSnapshot(`
        [
          "POST https://www.linkedin.com/oauth/v2/accessToken  ",
          "GET https://api.linkedin.com/rest/adAccounts/1/adCampaigns?search=(status:(values:List(ACTIVE)))&pageSize=1000 Bearer token 202611",
          "GET https://api.linkedin.com/rest/adAccounts/1/adCampaigns?search=(status:(values:List(ACTIVE)))&pageSize=1000&pageToken=a%20b Bearer token 202611",
        ]
      `);
    }),
  );

  it.effect("pages with start and count until the total", () =>
    Effect.gen(function* () {
      const { result, sent } = yield* runWith(
        (url) =>
          url.includes("accessToken")
            ? token
            : {
                status: 200,
                body: {
                  elements: url.includes("start=0") ? [{ id: 1 }, { id: 2 }] : [{ id: 3 }],
                  paging: { start: 0, count: 2, total: 3 },
                },
              },
        (client) =>
          client.list("conversions", Item, "/conversions", [["q", "account"]], {
            paging: "offset",
            pageSize: 2,
          }),
      );
      expect(result).toEqual([{ id: 1 }, { id: 2 }, { id: 3 }]);
      expect(sent.length).toBe(3);
    }),
  );

  it.effect("gets a new token once after a 401", () =>
    Effect.gen(function* () {
      const { result, sent } = yield* runWith(
        (url, call) =>
          url.includes("accessToken")
            ? token
            : call === 2
              ? { status: 401, body: { status: 401, code: "REVOKED_ACCESS_TOKEN" } }
              : { status: 200, body: { id: 7 } },
        (client) => client.get("ad_accounts", Item, "/adAccounts/7"),
      );
      expect(result).toEqual({ id: 7 });
      expect(sent.map((line) => line.split(" ")[1]?.split("?")[0])).toEqual([
        "https://www.linkedin.com/oauth/v2/accessToken",
        "https://api.linkedin.com/rest/adAccounts/7",
        "https://www.linkedin.com/oauth/v2/accessToken",
        "https://api.linkedin.com/rest/adAccounts/7",
      ]);
    }),
  );
});
