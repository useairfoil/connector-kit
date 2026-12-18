import { expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { ContactSchema } from "../src/schemas/contacts";
import { ConversationPartSchema, ConversationSchema } from "../src/schemas/conversations";
import { TicketSchema } from "../src/schemas/tickets";
import { AdminSchema } from "../src/schemas/workspace";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

it.effect("writes every table, with links between them", () =>
  Effect.gen(function* () {
    const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
    // Each row counts as a byte, so this writes the setup and a few groups.
    const layer = Layer.succeed(Ingestor.Ingestor)({
      ingest: (options) =>
        Ref.update(written, (all) => [...all, options]).pipe(
          Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
        ),
    });
    yield* Demo.run(demo, { bytes: 600, seed: 42, now, groupsPerChunk: 2 }).pipe(
      Effect.provide(layer),
    );
    const batches = yield* Ref.get(written);
    const rows = <S extends Schema.Top>(name: string, schema: S) =>
      Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
        batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
      );

    for (const [name, schema] of Object.entries(tableSchemas)) {
      expect(rows(name, schema).length, name).toBeGreaterThan(0);
    }
    const admins = new Set(rows("admins", AdminSchema).map(({ id }) => id));
    const contacts = new Set(rows("contacts", ContactSchema).map(({ id }) => id));
    const conversations = rows("conversations", ConversationSchema);
    const conversationIds = new Set(conversations.map(({ id }) => id));
    for (const conversation of conversations) {
      expect(admins.has(String(conversation.admin_assignee_id))).toBe(true);
      for (const id of conversation.contact_ids ?? []) expect(contacts.has(id)).toBe(true);
    }
    for (const part of rows("conversation_parts", ConversationPartSchema)) {
      expect(conversationIds.has(part.conversation_id)).toBe(true);
    }
    for (const ticket of rows("tickets", TicketSchema)) {
      for (const id of ticket.contact_ids ?? []) expect(contacts.has(id)).toBe(true);
    }
  }),
);
