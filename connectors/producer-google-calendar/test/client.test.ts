import { expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Option, Redacted, Ref, Schema } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import { GoogleCalendarClient } from "../src/index";

it.live("reads everything again when a sync token expired", () =>
  Effect.gen(function* () {
    const calls = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((request) =>
      Effect.gen(function* () {
        const url = new URL(request.url);
        for (const [key, value] of request.urlParams) url.searchParams.append(key, String(value));
        yield* Ref.update(calls, (all) => [...all, `${url.pathname}${url.search}`]);
        const respond = (status: number, body: unknown) =>
          HttpClientResponse.fromWeb(
            request,
            new Response(JSON.stringify(body), {
              status,
              headers: { "content-type": "application/json" },
            }),
          );
        if (url.pathname === "/token") return respond(200, { access_token: "a", expires_in: 3600 });
        if (url.searchParams.get("syncToken") === "old") {
          return respond(410, { error: { errors: [{ reason: "fullSyncRequired" }] } });
        }
        return url.searchParams.has("pageToken")
          ? respond(200, { items: [{ id: "2" }], nextSyncToken: "new" })
          : respond(200, { items: [{ id: "1" }], nextPageToken: "p2" });
      }),
    );
    const result = yield* GoogleCalendarClient.GoogleCalendarClient.pipe(
      Effect.flatMap((client) =>
        client.sync(Schema.Struct({ id: Schema.String }), "/users/me/settings", {
          syncToken: "old",
        }),
      ),
      Effect.provide(
        GoogleCalendarClient.layer({
          clientId: "id",
          clientSecret: Redacted.make("secret"),
          refreshToken: Redacted.make("refresh"),
          calendarIds: Option.none(),
        }).pipe(Layer.provide(Layer.succeed(HttpClient.HttpClient)(http))),
      ),
      Effect.provideService(Metric.MetricRegistry, new Map()),
    );

    expect({ result, calls: yield* Ref.get(calls) }).toMatchInlineSnapshot(`
      {
        "calls": [
          "/token",
          "/calendar/v3/users/me/settings?syncToken=old",
          "/calendar/v3/users/me/settings",
          "/calendar/v3/users/me/settings?pageToken=p2",
        ],
        "result": {
          "items": [
            {
              "id": "1",
            },
            {
              "id": "2",
            },
          ],
          "nextSyncToken": "new",
        },
      }
    `);
  }),
);
