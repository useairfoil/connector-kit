import { Resource } from "@useairfoil/connector-kit";
import { Effect, Ref, Schema } from "effect";

import type { Context } from "./context";

import {
  CollectorFields,
  CollectorSchema,
  MessageFields,
  MessageSchema,
  RecipientFields,
  RecipientSchema,
} from "../schemas/collectors";
import { perParentSnapshot } from "./shared";

const Collector = Schema.Struct(CollectorFields);

/**
 * Full settings cost one call per collector, so they are read again only when
 * `date_modified` moves. The list's `response_count` moves without it.
 */
export const makeCollectors = Effect.fnUntraced(function* ({ client, collectors }: Context) {
  type Item = Effect.Success<typeof collectors>[number];
  const known = yield* Ref.make(
    new Map<string, { modified: Item["date_modified"]; row: typeof Collector.Type }>(),
  );
  const read = (item: Item) =>
    Ref.get(known).pipe(
      Effect.flatMap((cache) => {
        const hit = cache.get(item.id);
        return hit !== undefined && hit.modified === item.date_modified
          ? Effect.succeed(hit.row)
          : client
              .get(Collector, `/collectors/${item.id}`)
              .pipe(
                Effect.tap((row) =>
                  Ref.update(known, (all) =>
                    new Map(all).set(item.id, { modified: item.date_modified, row }),
                  ),
                ),
              );
      }),
      Effect.map((row) => [{ ...row, response_count: item.response_count ?? row.response_count }]),
    );
  return Resource.entity({
    name: "collectors",
    rowSchema: CollectorSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(collectors, read)),
  });
});

const Message = Schema.Struct(MessageFields);

export const makeMessages = Effect.fnUntraced(function* ({ client, messages }: Context) {
  return Resource.entity({
    name: "collector_messages",
    rowSchema: MessageSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(messages, ({ id, collector_id }) =>
      client
        .get(Message, `/collectors/${collector_id}/messages/${id}`)
        .pipe(
          Effect.map((message) => [{ key: `${collector_id}:${id}`, collector_id, ...message }]),
        ),
    )),
  });
});

const Recipient = Schema.Struct(RecipientFields);

export const makeRecipients = Effect.fnUntraced(function* ({ client, messages }: Context) {
  return Resource.entity({
    name: "message_recipients",
    rowSchema: RecipientSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(messages, ({ id, collector_id }) =>
      client
        .list(Recipient, `/collectors/${collector_id}/messages/${id}/recipients`, {
          include: "survey_response_status,mail_status,custom_fields,extra_fields",
        })
        .pipe(
          Effect.map((recipients) =>
            recipients.map((recipient) => ({
              key: `${id}:${recipient.id}`,
              collector_id,
              message_id: id,
              ...recipient,
            })),
          ),
        ),
    )),
  });
});
