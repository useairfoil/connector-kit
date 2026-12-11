import { ConnectorError, type ResourceDefinition, Webhook } from "@useairfoil/connector-kit";
import { Effect, Option, Result, Schema } from "effect";
import { HttpServerResponse } from "effect/http";

import { manifest } from "../manifest";
import { webhookSubscriptions } from "./events";
import { verifySignature } from "./signature";

export const webhookPath = manifest.webhook.path;

export const EventSchema = Schema.Union([
  // Sent once, unsigned, when the customer makes the subscription.
  Schema.Struct({ verification_token: Schema.String }),
  Schema.Struct({
    type: Schema.String,
    entity: Schema.Struct({ id: Schema.String, type: Schema.String }),
    data: Schema.optional(Schema.Struct({ page_id: Schema.optional(Schema.String) })),
  }),
]);
type Event = typeof EventSchema.Type;

const tablesFor = (type: string) =>
  webhookSubscriptions
    .filter(({ types }) => types.some((each) => each === type))
    .map(({ resource }) => resource);

/** The tables an event reads again, and the record each reads. A comment event names its page. */
export const deliveries = (event: Event): ReadonlyArray<readonly [string, string]> => {
  if ("verification_token" in event) return [];
  const id = event.entity.type === "comment" ? event.data?.page_id : event.entity.id;
  return id === undefined ? [] : tablesFor(event.type).map((table) => [table, id] as const);
};

export const makeWebhookRoute = (options: {
  /** Empty until the customer adds the token Notion sent. Events are refused till then. */
  readonly secret: Option.Option<string>;
  readonly resources: ReadonlyMap<string, ResourceDefinition>;
}) => {
  const verify = (rawBody: Uint8Array, signature: string | undefined) =>
    Option.match(options.secret, {
      onNone: () =>
        Effect.fail(
          new ConnectorError({ message: "Notion webhook verification token is not set" }),
        ),
      onSome: (secret) => verifySignature({ rawBody, signature, secret }),
    });
  return Webhook.route({
    path: webhookPath,
    ackMode: "after-enqueue",
    setupToken: (payload) =>
      "verification_token" in payload ? Option.some(payload.verification_token) : Option.none(),
    verify: ({ request, rawBody, payload }) =>
      verify(rawBody, request.headers["x-notion-signature"]).pipe(
        Effect.as("type" in payload && tablesFor(payload.type).length > 0),
      ),
    schema: EventSchema,
    handler: ({ request, rawBody, payload, to }) =>
      Effect.gen(function* () {
        // The token comes before we can know it, so there is nothing to check.
        if ("verification_token" in payload) return HttpServerResponse.jsonUnsafe({ ok: true });
        const verified = yield* verify(rawBody, request.headers["x-notion-signature"]).pipe(
          Effect.result,
        );
        if (Result.isFailure(verified)) {
          return HttpServerResponse.jsonUnsafe(
            { ok: false, error: verified.failure.message },
            { status: 401 },
          );
        }
        yield* Effect.forEach(
          deliveries(payload),
          ([table, id]) => {
            const resource = options.resources.get(table);
            return resource === undefined ? Effect.void : to(resource, { id });
          },
          { discard: true, concurrency: "unbounded" },
        );
        return HttpServerResponse.jsonUnsafe({ ok: true });
      }),
  });
};
