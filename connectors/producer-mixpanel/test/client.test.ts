import { describe, expect, it } from "@effect/vitest";
import { Effect, Layer, Metric, Option, Redacted, Ref } from "effect";
import { HttpClient, HttpClientResponse } from "effect/http";

import type { MixpanelConfig } from "../src/manifest";

import { MixpanelClient } from "../src/index";
import { ExportEventSchema } from "../src/schemas/events";
import { EngagePageSchema } from "../src/schemas/profiles";

const config = (region: MixpanelConfig["region"]): MixpanelConfig => ({
  serviceAccountUsername: "acme.mp-service-account",
  serviceAccountSecret: Redacted.make("secret"),
  projectId: 1000001,
  workspaceId: 1000002,
  region,
  startDate: Option.none(),
  lookbackDays: 5,
  groupIds: Option.none(),
});

/** Runs `use` with a client whose server answers `body` and records requests. */
const withServer = <A>(
  region: MixpanelConfig["region"],
  body: string,
  use: (client: MixpanelClient.MixpanelClientService) => Effect.Effect<A, unknown>,
) =>
  Effect.gen(function* () {
    const sent = yield* Ref.make<ReadonlyArray<string>>([]);
    const http = HttpClient.make((request) =>
      Effect.gen(function* () {
        const url = new URL(request.url);
        for (const [key, value] of request.urlParams) url.searchParams.append(key, String(value));
        const form =
          request.body._tag === "Uint8Array" ? new TextDecoder().decode(request.body.body) : "";
        yield* Ref.update(sent, (all) => [
          ...all,
          [request.method, url.href, request.headers.authorization, form].join(" ").trim(),
        ]);
        return HttpClientResponse.fromWeb(request, new Response(body));
      }),
    );
    const result = yield* MixpanelClient.MixpanelClient.pipe(
      Effect.flatMap(use),
      Effect.provide(
        MixpanelClient.layer(config(region)).pipe(
          Layer.provide(Layer.succeed(HttpClient.HttpClient)(http)),
        ),
      ),
      Effect.provideService(Metric.MetricRegistry, new Map()),
    );
    return { result, sent: yield* Ref.get(sent) };
  });

describe("client", () => {
  // The sample from Mixpanel's export docs. It has no `distinct_id`.
  const exportBody = [
    '{"event":"Signed up","properties":{"time":1602611311,"$insert_id":"hpuDqcvpltpCjBsebtxwadtEBDnFAdycabFb","mp_processing_time_ms":1602625711874}}',
    '{"event":"Signed up","properties":{"time":1602787121,"$insert_id":"jajcebutltmvhbbholfhxtCcycwnBjDtndha","mp_processing_time_ms":1602801521561}}',
    "",
  ].join("\n");

  it.live("reads an export line by line, with the project ID", () =>
    Effect.gen(function* () {
      const { result, sent } = yield* withServer("us", exportBody, (client) =>
        client.export(ExportEventSchema, { from_date: "2020-10-13", to_date: "2020-10-13" }),
      );

      expect(sent).toMatchInlineSnapshot(`
        [
          "GET https://data.mixpanel.com/api/2.0/export?project_id=1000001&from_date=2020-10-13&to_date=2020-10-13 Basic YWNtZS5tcC1zZXJ2aWNlLWFjY291bnQ6c2VjcmV0",
        ]
      `);
      expect(result.map((event) => event.properties.$insert_id)).toMatchInlineSnapshot(`
        [
          "hpuDqcvpltpCjBsebtxwadtEBDnFAdycabFb",
          "jajcebutltmvhbbholfhxtCcycwnBjDtndha",
        ]
      `);
    }),
  );

  // The sample from Mixpanel's engage docs.
  const engageBody = JSON.stringify({
    page: 0,
    page_size: 1000,
    results: [
      {
        $distinct_id: 4,
        $properties: {
          $created: "2008-12-12T11:20:47",
          $email: "example@mixpanel.com",
          $first_name: "Example",
          $last_name: "Name",
          $last_seen: "2008-06-09T23:08:40",
        },
      },
    ],
    session_id: "1234567890-EXAMPL",
    status: "ok",
    total: 1,
  });

  it.live("posts Query API forms to the region's host, with the project and workspace", () =>
    Effect.gen(function* () {
      const { result, sent } = yield* withServer("eu", engageBody, (client) =>
        client.json(EngagePageSchema, { api: "query", path: "/engage", form: { page: 0 } }),
      );

      expect(sent).toMatchInlineSnapshot(`
        [
          "POST https://eu.mixpanel.com/api/query/engage?project_id=1000001&workspace_id=1000002 Basic YWNtZS5tcC1zZXJ2aWNlLWFjY291bnQ6c2VjcmV0 page=0",
        ]
      `);
      expect(result.results.map((profile) => profile.$distinct_id)).toEqual(["4"]);
    }),
  );
});
