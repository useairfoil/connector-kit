import { Connector, Cursor, Fetch, Resource, Webhook } from "@useairfoil/connector-kit";
import { Config, Context, DateTime, Duration, Effect, Layer, Redacted, Result } from "effect";
import { type HttpServerRequest, HttpServerResponse } from "effect/http";

import type { TemplateConfig, TemplateWebhookConfig } from "./manifest";

import * as TemplateApiClient from "./api";
import { manifest } from "./manifest";
import { PostSchema, WebhookPayloadSchema } from "./schemas";
import { verifySignature } from "./signature";

export type { TemplateConfig, TemplateWebhookConfig } from "./manifest";
export { manifest, TemplateConfigDef } from "./manifest";

const changesInterval = Duration.minutes(5);

const build = Effect.gen(function* () {
  const api = yield* TemplateApiClient.TemplateApiClient;

  const Posts = Resource.entity({
    name: "posts",
    rowSchema: PostSchema,
    version: "version",

    check: api.fetchList(PostSchema, "/posts", { page: 1, limit: 1 }).pipe(Effect.asVoid),
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor }) => {
        const page = typeof pageCursor === "number" ? pageCursor : 1;
        return api.fetchList(PostSchema, "/posts", { page, limit: 10 }).pipe(
          Effect.map((response) => ({
            rows: response.items,
            nextPageCursor: response.hasMore ? page + 1 : page,
            hasMore: response.hasMore,
          })),
        );
      },
    }),
    // This API can't filter by update time, so each run reads the newest page.
    // A real provider gets the cursor as its "updated since" filter.
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: changesInterval,
      fetch: () =>
        Effect.all([
          api.fetchList(PostSchema, "/posts", { page: 1, limit: 10 }),
          DateTime.now,
        ]).pipe(
          Effect.map(([response, now]) => ({
            rows: response.items,
            cursor: DateTime.formatIso(now),
          })),
        ),
    }),
    webhook: {
      schema: WebhookPayloadSchema,
      handler: ({ payload }) =>
        Effect.succeed([
          payload.type === "post.deleted"
            ? { id: payload.data.id, version: payload.timestamp, _af_deleted: true }
            : { ...payload.data, version: payload.timestamp },
        ]),
    },
  });

  const makeWebhookRoute = (config: TemplateWebhookConfig) => {
    const secret = Redacted.value(config.webhookSecret);
    const authenticate = (context: {
      readonly request: HttpServerRequest.HttpServerRequest;
      readonly rawBody: Uint8Array;
    }) =>
      verifySignature({
        rawBody: context.rawBody,
        header: context.request.headers["x-template-signature"],
        secret,
      });

    return Webhook.route({
      path: manifest.webhook.path,
      ackMode: "after-enqueue",
      schema: WebhookPayloadSchema,
      // Only used while the platform confirms the webhook setup.
      verify: (context) => authenticate(context).pipe(Effect.as(true)),
      handler: ({ request, rawBody, payload, to }) =>
        Effect.gen(function* () {
          const verified = yield* authenticate({ request, rawBody }).pipe(Effect.result);
          if (Result.isFailure(verified)) {
            return HttpServerResponse.jsonUnsafe(
              { ok: false, error: verified.failure.message },
              { status: 401 },
            );
          }

          yield* to(Posts, payload);
          return HttpServerResponse.jsonUnsafe({ ok: true });
        }),
    });
  };

  return {
    connector: Connector.define({
      name: manifest.name,
      title: manifest.title,
      resources: [Posts],
    }),
    webhooks: (config: TemplateWebhookConfig) => Effect.succeed([makeWebhookRoute(config)]),
  };
});

export const resources = build.pipe(Effect.map(({ connector }) => connector.resources));

export const webhooks = (config: TemplateWebhookConfig) =>
  build.pipe(Effect.flatMap((built) => built.webhooks(config)));

export const make = Effect.fnUntraced(function* (config: TemplateConfig) {
  const built = yield* build;
  const webhooks = yield* built.webhooks(config);

  return Connector.define({ ...built.connector, webhooks });
});

export type TemplateConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class TemplateConnector extends Context.Service<
  TemplateConnector,
  TemplateConnectorRuntime
>()("@useairfoil/producer-template/TemplateConnector") {}

export const layer = (config: TemplateConfig) =>
  Layer.effect(TemplateConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "template" })),
  ).pipe(Layer.provide(TemplateApiClient.layer(config)));

export const layerConfig = (config: Config.Wrap<TemplateConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
