import { type ResourceDefinition, Webhook } from "@useairfoil/connector-kit";
import { Array, Effect, Result, Schema } from "effect";
import { type HttpServerRequest, HttpServerResponse } from "effect/http";

import { manifest } from "../manifest";
import { verifySignature } from "./signature";

const PayloadSchema = Schema.Struct({
  events: Schema.Array(Schema.Struct({ resourceId: Schema.String, eventCategory: Schema.String })),
});

export const makeWebhookRoute = (options: {
  readonly key: string;
  /** Resources by Xero event category, such as `INVOICE`. */
  readonly targets: ReadonlyMap<string, ResourceDefinition>;
}) => {
  const verify = (request: HttpServerRequest.HttpServerRequest, rawBody: Uint8Array) =>
    verifySignature({ rawBody, header: request.headers["x-xero-signature"], key: options.key });

  return Webhook.route({
    path: manifest.webhook.path,
    // Xero wants a reply within 5 seconds, so records are read after the reply.
    ackMode: "after-enqueue",
    verify: ({ request, rawBody }) => verify(request, rawBody).pipe(Effect.as(true)),
    schema: PayloadSchema,
    handler: ({ request, rawBody, payload, to }) =>
      Effect.gen(function* () {
        // Xero's setup check sends bad signatures on purpose and wants a 401.
        const verified = yield* verify(request, rawBody).pipe(Effect.result);
        if (Result.isFailure(verified)) {
          return HttpServerResponse.empty({ status: 401 });
        }
        const byCategory = Array.groupBy(payload.events, (event) => event.eventCategory);
        yield* Effect.forEach(
          Object.entries(byCategory),
          ([category, events]) => {
            const resource = options.targets.get(category);
            return resource === undefined
              ? Effect.void
              : to(
                  resource,
                  events.map((event) => event.resourceId),
                );
          },
          { discard: true },
        );
        return HttpServerResponse.empty({ status: 200 });
      }),
  });
};
