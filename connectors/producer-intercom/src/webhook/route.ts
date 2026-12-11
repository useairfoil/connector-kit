import { ConnectorError, type ResourceDefinition, Webhook } from "@useairfoil/connector-kit";
import { Effect, Result, Schema } from "effect";
import { HttpServerResponse } from "effect/http";

import { manifest } from "../manifest";
import { Id, Json, Optional, RefIds, StringMap, Time } from "../schemas/shared";
import {
  callTopics,
  companyTopics,
  contactTopics,
  contentStatTopics,
  conversationTopics,
  eventTopic,
  executionTopic,
  ticketTopics,
  webhookSubscriptions,
} from "./events";
import { verifySignature } from "./signature";

export const webhookPath = manifest.webhook.path;

export const NotificationSchema = Schema.Struct({
  topic: Schema.String,
  created_at: Time,
  data: Schema.Struct({ item: Schema.Unknown }),
});
type Notification = typeof NotificationSchema.Type;

const Ref = Optional(Schema.Struct({ id: Id }));

// Contact tag items hold the contact under `contact`, call items name their
// conversation, and `contact.merged` names the contact merged away.
const RecordItem = Schema.Struct({
  id: Optional(Id),
  contact: Ref,
  company: Ref,
  conversation_id: Optional(Id),
  conversation: Ref,
  merged_from: Ref,
});

const ContentStatItem = Schema.Struct({
  created_at: Time,
  content_stat: Schema.Struct({
    id: Id,
    content_type: Schema.String,
    content_id: Optional(Id),
    content_title: Optional(Schema.String),
    stat_type: Schema.String,
    ruleset_id: Optional(Id),
    ruleset_version_id: Optional(Id),
    receipt_id: Optional(Id),
    series_id: Optional(Id),
    series_title: Optional(Schema.String),
    node_id: Optional(Id),
    tags: Optional(RefIds("data")),
  }),
  contact: Ref,
  company: Ref,
  answer: Optional(Json),
  answers: Optional(Json),
});

const EventItem = Schema.Struct({
  id: Id,
  intercom_user_id: Id,
  event_name: Schema.String,
  created_at: Time,
  metadata: Optional(StringMap),
});

const ExecutionItem = Schema.Struct({ id: Id, action_id: Id });

const decodeError = (cause: unknown) =>
  new ConnectorError({ message: "Invalid Intercom webhook payload", cause });

const decodeItem = <A>(schema: Schema.Decoder<A>, notification: Notification) =>
  Schema.decodeUnknownEffect(schema)(notification.data.item).pipe(Effect.mapError(decodeError));

const has = (topics: ReadonlyArray<string>, topic: string) => topics.includes(topic);

const tablesFor = (topic: string) =>
  webhookSubscriptions
    .filter(({ types }) => types.some((type) => type === topic))
    .map(({ resource }) => resource);

export const deliveries = (
  notification: Notification,
): Effect.Effect<ReadonlyArray<readonly [string, unknown]>, ConnectorError> =>
  Effect.gen(function* () {
    const { topic, created_at: time } = notification;
    const tables = tablesFor(topic);
    const target = (id: string, deleted = false) => ({ id, deleted, time });
    const toAll = (payload: unknown) => tables.map((table) => [table, payload] as const);
    if (tables.length === 0) return [];

    if (has(contentStatTopics, topic)) {
      const {
        content_stat: stat,
        contact,
        company,
        answer,
        answers,
        created_at,
      } = yield* decodeItem(ContentStatItem, notification);
      const { tags, ...fields } = stat;
      return toAll({
        ...fields,
        tag_ids: tags ?? [],
        contact_id: contact?.id,
        company_id: company?.id,
        answers: answers ?? answer,
        created_at,
      });
    }
    if (topic === eventTopic) {
      const { intercom_user_id, ...event } = yield* decodeItem(EventItem, notification);
      return toAll({ ...event, contact_id: intercom_user_id });
    }
    if (topic === executionTopic) {
      const execution = yield* decodeItem(ExecutionItem, notification);
      return toAll({ data_connector_id: execution.action_id, id: execution.id });
    }

    const item = yield* decodeItem(RecordItem, notification);
    if (has(contactTopics, topic)) {
      const id = item.contact?.id ?? item.id;
      // Archived contacts are left out of the API like deleted ones.
      const deleted = topic === "contact.deleted" || topic === "contact.archived";
      return [
        ...(id == null ? [] : toAll(target(id, deleted))),
        ...(item.merged_from == null ? [] : toAll(target(item.merged_from.id, true))),
      ];
    }
    if (has(companyTopics, topic)) {
      const id = item.company?.id ?? item.id;
      return [
        ...(id == null ? [] : toAll(target(id, topic === "company.deleted"))),
        ...(item.contact == null ? [] : [["contacts", target(item.contact.id)] as const]),
      ];
    }
    const id = has(conversationTopics, topic)
      ? (item.conversation_id ?? item.conversation?.id ?? item.id)
      : has(callTopics, topic)
        ? item.conversation_id
        : has(ticketTopics, topic)
          ? item.id
          : "";
    return id == null ? [] : toAll(target(id, topic === "conversation.deleted"));
  });

export const makeWebhookRoute = (options: {
  readonly secret: string;
  readonly resources: ReadonlyMap<string, ResourceDefinition>;
}) =>
  Webhook.route({
    path: webhookPath,
    ackMode: "after-enqueue",
    verify: ({ request, rawBody, payload }) =>
      verifySignature({
        rawBody,
        signature: request.headers["x-hub-signature"],
        secret: options.secret,
      }).pipe(Effect.as(tablesFor(payload.topic).length > 0)),
    schema: NotificationSchema,
    handler: ({ request, rawBody, payload, to }) =>
      Effect.gen(function* () {
        const verified = yield* verifySignature({
          rawBody,
          signature: request.headers["x-hub-signature"],
          secret: options.secret,
        }).pipe(Effect.result);
        if (Result.isFailure(verified)) {
          return HttpServerResponse.jsonUnsafe(
            { ok: false, error: verified.failure.message },
            { status: 401 },
          );
        }
        // Other topics, such as `ping`, send nothing and get a 200.
        const sends = yield* deliveries(payload);
        yield* Effect.forEach(
          sends,
          ([table, target]) => {
            const resource = options.resources.get(table);
            return resource === undefined ? Effect.void : to(resource, target);
          },
          // One conversation event reads for 6 tables. Intercom resends if we
          // take over 5 seconds, so read them at the same time.
          { discard: true, concurrency: "unbounded" },
        );
        return HttpServerResponse.jsonUnsafe({ ok: true });
      }),
  });
