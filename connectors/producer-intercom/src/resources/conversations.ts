import { type ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { Array as Arr, DateTime, Effect, Option, Schema, Stream } from "effect";

import { type IntercomClientService, pageSize } from "../client/client";
import {
  CallApi,
  CallSchema,
  ConversationApi,
  ConversationPartSchema,
  ConversationSchema,
  DeletedConversationApi,
  HandlingEventApi,
  HandlingEventSchema,
  HitlEventApi,
  HitlEventSchema,
  PartApi,
  SideConversationPartSchema,
  TeamSegmentApi,
  TeamSegmentSchema,
  TranscriptTurnSchema,
} from "../schemas/conversations";
import { WebhookTargetSchema } from "../schemas/shared";
import {
  changedSince,
  changesInterval,
  concurrency,
  lookBackFrom,
  type Search,
  searchPages,
} from "./shared";

// The calls search takes up to 20 conversation IDs.
const callsPerSearch = 20;

const ConversationRef = Schema.Struct({ id: Schema.String });
type ConversationRef = typeof ConversationRef.Type;

const conversationSearch: Search<ConversationRef> = {
  path: "/conversations/search",
  key: "conversations",
  item: ConversationRef,
};

const ConversationParts = Schema.Struct({
  conversation_parts: Schema.Struct({
    conversation_parts: Schema.Array(PartApi),
    pages: Schema.optional(
      Schema.NullOr(Schema.Struct({ total_pages: Schema.optional(Schema.NullOr(Schema.Number)) })),
    ),
  }),
});
const HandlingEvents = Schema.Struct({ handling_events: Schema.Array(HandlingEventApi) });
const TeamSegments = Schema.Struct({ team_handling_segments: Schema.Array(TeamSegmentApi) });
const HitlEvents = Schema.Struct({ data: Schema.Array(HitlEventApi) });
const SideConversation = Schema.Struct({
  side_conversation_id: Schema.String,
  conversation_parts: Schema.Array(PartApi),
});
// The docs say `{ data }`, but with no calls the API answers `[]`.
const Calls = Schema.Union([Schema.Struct({ data: Schema.Array(CallApi) }), Schema.Array(CallApi)]);

const keyed = <A>(conversationId: string, items: ReadonlyArray<A>) =>
  items.map((item, index) => ({
    key: `${conversationId}:${index}`,
    conversation_id: conversationId,
    ...item,
  }));

export const makeConversations = (client: IntercomClientService) => {
  const conversationRows = (id: string) =>
    client
      .find(ConversationApi, `/conversations/${id}`, { include_scorecards: true })
      .pipe(Effect.map(Option.toArray));

  /** All parts of a conversation. Sent with `page`, they come oldest first. */
  const partRows = (id: string) =>
    Effect.gen(function* () {
      const path = `/conversations/${id}`;
      const first = yield* client.find(ConversationParts, path, { page: 1 });
      if (Option.isNone(first)) return [];
      const { conversation_parts: parts } = first.value;
      const pages = parts.pages?.total_pages ?? 1;
      const rest = yield* Effect.forEach(pages > 1 ? Arr.range(2, pages) : [], (page) =>
        client
          .get(ConversationParts, path, { page })
          .pipe(Effect.map((next) => next.conversation_parts.conversation_parts)),
      );
      return [...parts.conversation_parts, ...rest.flat()].map((part) => ({
        ...part,
        conversation_id: id,
      }));
    });

  const handlingEvents = (id: string) =>
    client.find(HandlingEvents, `/conversations/${id}/handling_events`).pipe(
      Effect.map((found) =>
        Option.match(found, {
          onNone: () => [],
          onSome: (body) => keyed(id, body.handling_events),
        }),
      ),
    );

  // Segments have no time of their own that changes, so the read time orders them.
  const teamSegments = (id: string) =>
    Effect.all([
      client.find(TeamSegments, `/conversations/${id}/team_handling_segments`),
      DateTime.nowAsDate,
    ]).pipe(
      Effect.map(([found, readAt]) =>
        Option.match(found, {
          onNone: () => [],
          onSome: (body) =>
            keyed(id, body.team_handling_segments).map((segment) => ({ ...segment, readAt })),
        }),
      ),
    );

  const hitlEvents = (id: string) =>
    client
      .find(HitlEvents, `/conversations/${id}/hitl_events`)
      .pipe(
        Effect.map((found) =>
          Option.match(found, { onNone: () => [], onSome: (body) => keyed(id, body.data) }),
        ),
      );

  const sideConversationParts = (id: string) =>
    client
      .listIfFound(
        SideConversation,
        `/conversations/${id}/side_conversations`,
        "side_conversations",
      )
      .pipe(
        Effect.map(Option.getOrElse(() => [])),
        Effect.map((sides) =>
          sides.flatMap((side) =>
            side.conversation_parts.map((part) => ({
              ...part,
              conversation_id: id,
              side_conversation_id: side.side_conversation_id,
            })),
          ),
        ),
      );

  const readCalls = (ids: ReadonlyArray<string>) =>
    Effect.forEach(Arr.chunksOf(ids, callsPerSearch), (chunk) =>
      client
        .post(Calls, "/calls/search", { conversation_ids: chunk })
        .pipe(Effect.map((body) => ("data" in body ? body.data : body))),
    ).pipe(Effect.map((lists) => lists.flat()));
  const callRows = (ids: ReadonlyArray<string>) =>
    readCalls(ids).pipe(Effect.map((calls) => calls.map(({ transcript: _, ...call }) => call)));
  const transcriptRows = (ids: ReadonlyArray<string>) =>
    readCalls(ids).pipe(
      Effect.map((calls) =>
        calls.flatMap((call) =>
          (call.transcript ?? []).map((turn, index) => ({
            ...turn,
            key: `${call.id}:${index}`,
            call_id: call.id,
            call_updated_at: call.updated_at,
          })),
        ),
      ),
    );

  type ReadFor<Row> = (id: string) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>;
  type ReadMany<Row> = (
    ids: ReadonlyArray<string>,
  ) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>;
  const each =
    <Row>(read: ReadFor<Row>): ReadMany<Row> =>
    (ids) =>
      Effect.forEach(ids, read, { concurrency }).pipe(Effect.map(Arr.flatten));

  const firstConversation = client
    .search(ConversationRef, conversationSearch.path, {
      key: conversationSearch.key,
      query: { field: "updated_at", operator: ">", value: 0 },
      sortBy: "updated_at",
    })
    .pipe(Effect.map(({ items }) => items.slice(0, 1).map(({ id }) => id)));

  /**
   * Sources for a list read per conversation. Each table reads the changed
   * conversations itself, so one that fails doesn't stop the others.
   */
  const perConversation = <Row extends object>(read: ReadMany<Row>) => ({
    check: firstConversation.pipe(Effect.flatMap(read), Effect.asVoid),
    backfill: searchPages(client, conversationSearch, (items) => read(items.map(({ id }) => id))),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        changedSince(client, conversationSearch, cursor).pipe(
          Effect.flatMap(({ items, cursor }) =>
            Effect.map(read(items.map(({ id }) => id)), (rows) => ({ rows, cursor })),
          ),
        ),
    }),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }: { readonly payload: typeof WebhookTargetSchema.Type }) =>
        payload.deleted ? Effect.succeed([]) : read([payload.id]),
    },
  });

  // The list is newest first.
  const deletedSince = (since: Date) =>
    Stream.paginate(1, (page) =>
      client
        .get(
          Schema.Struct({
            conversations: Schema.Array(DeletedConversationApi),
            pages: Schema.optional(
              Schema.NullOr(
                Schema.Struct({ total_pages: Schema.optional(Schema.NullOr(Schema.Number)) }),
              ),
            ),
          }),
          "/conversations/deleted",
          { order: "desc", page, per_page: pageSize },
        )
        .pipe(
          Effect.map((body) => {
            const recent = body.conversations.filter(({ deleted_at }) => deleted_at > since);
            const more =
              recent.length === body.conversations.length && page < (body.pages?.total_pages ?? 0);
            return [recent, more ? Option.some(page + 1) : Option.none()] as const;
          }),
        ),
    ).pipe(
      Stream.runCollect,
      Effect.map((items) =>
        items.map(({ id, deleted_at }) => ({
          id,
          updated_at: deleted_at,
          _af_deleted: true as const,
        })),
      ),
    );

  return [
    Resource.entity({
      name: "conversations",
      rowSchema: ConversationSchema,
      version: "updated_at",
      ...perConversation(each(conversationRows)),
      changes: Fetch.changes({
        cursor: Cursor.isoDateTime(),
        interval: changesInterval,
        fetch: ({ cursor }) =>
          Effect.gen(function* () {
            const changed = yield* changedSince(client, conversationSearch, cursor);
            const rows = yield* Effect.all([
              each(conversationRows)(changed.items.map(({ id }) => id)),
              deletedSince(lookBackFrom(cursor)),
            ]);
            return { rows: rows.flat(), cursor: changed.cursor };
          }),
      }),
      webhook: {
        schema: WebhookTargetSchema,
        handler: ({ payload }) =>
          payload.deleted
            ? Effect.succeed([
                { id: payload.id, updated_at: payload.time, _af_deleted: true as const },
              ])
            : conversationRows(payload.id),
      },
    }),

    Resource.entity({
      name: "conversation_parts",
      rowSchema: ConversationPartSchema,
      version: "updated_at",
      ...perConversation(each(partRows)),
    }),

    Resource.entity({
      name: "conversation_handling_events",
      rowSchema: HandlingEventSchema,
      version: "timestamp",
      ...perConversation(each(handlingEvents)),
    }),

    Resource.entity({
      name: "conversation_team_segments",
      rowSchema: TeamSegmentSchema,
      version: "readAt",
      ...perConversation(each(teamSegments)),
    }),

    Resource.entity({
      name: "side_conversation_parts",
      rowSchema: SideConversationPartSchema,
      version: "updated_at",
      ...perConversation(each(sideConversationParts)),
    }),

    Resource.entity({
      name: "conversation_hitl_events",
      rowSchema: HitlEventSchema,
      version: "created_at",
      ...perConversation(each(hitlEvents)),
    }),

    Resource.entity({
      name: "calls",
      rowSchema: CallSchema,
      version: "updated_at",
      ...perConversation(callRows),
    }),

    Resource.entity({
      name: "call_transcript_turns",
      rowSchema: TranscriptTurnSchema,
      version: "call_updated_at",
      ...perConversation(transcriptRows),
    }),
  ] as const;
};
