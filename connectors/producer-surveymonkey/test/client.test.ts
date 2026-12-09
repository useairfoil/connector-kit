import { expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { SurveyMonkeyClient } from "../src/index";

it.effect("reads every page, and names the API error", () =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((request) =>
      Effect.gen(function* () {
        const url = new URL(request.url);
        for (const [key, value] of request.urlParams) url.searchParams.append(key, String(value));
        yield* Ref.update(calls, (all) => [...all, `${url.host}${url.pathname}${url.search}`]);
        const respond = (status: number, body: unknown) =>
          HttpClientResponse.fromWeb(
            request,
            new Response(JSON.stringify(body), {
              status,
              headers: { "content-type": "application/json" },
            }),
          );
        if (url.pathname.endsWith("/responses/bulk")) {
          return respond(402, {
            error: { id: 1005, message: "Account must be upgraded to access this feature." },
          });
        }
        return url.searchParams.get("page") === "1"
          ? respond(200, { data: [{ id: "1" }], links: { next: "page 2" } })
          : respond(200, { data: [{ id: "2" }], links: {} });
      }),
    );
    const result = yield* SurveyMonkeyClient.SurveyMonkeyClient.pipe(
      Effect.flatMap((client) =>
        Effect.all({
          list: client.list(Schema.Struct({ id: Schema.String }), "/surveys"),
          error: client
            .list(Schema.Struct({ id: Schema.String }), "/surveys/1/responses/bulk")
            .pipe(
              Effect.flip,
              Effect.map(({ message }) => message),
            ),
        }),
      ),
      Effect.provide(
        SurveyMonkeyClient.layer({ accessToken: Redacted.make("token"), region: "eu" }).pipe(
          Layer.provide(Layer.succeed(HttpClient.HttpClient)(http)),
        ),
      ),
      Effect.provideService(Metric.MetricRegistry, new Map()),
    );

    expect({ result, calls: yield* Ref.get(calls) }).toMatchInlineSnapshot(`
      {
        "calls": [
          "api.eu.surveymonkey.com/v3/surveys?per_page=1000&page=1",
          "api.eu.surveymonkey.com/v3/surveys?per_page=1000&page=2",
          "api.eu.surveymonkey.com/v3/surveys/1/responses/bulk?per_page=1000&page=1",
        ],
        "result": {
          "error": "SurveyMonkey API returned 402 for /surveys/1/responses/bulk: 1005: Account must be upgraded to access this feature.",
          "list": [
            {
              "id": "1",
            },
            {
              "id": "2",
            },
          ],
        },
      }
    `);
  }),
);
