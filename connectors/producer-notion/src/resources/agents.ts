import { type ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Stream, Struct } from "effect";

import type { NotionClientService } from "../client/client";

import {
  AgentApi,
  AgentSchema,
  AgentSessionEventSchema,
  AgentSessionSchema,
} from "../schemas/agents";
import { changesInterval, concurrency, hourly, snapshot } from "./shared";

// These need the connection's "View sessions and interact with agents"
// capability, and see only Custom Agents shared with the connection. Without
// it, their checks fail and the other tables go on.

const agents = (client: NotionClientService) =>
  client.stream(AgentApi, { path: "/agents/query", body: {} }).pipe(Stream.runCollect);

export const makeAgents = Effect.fnUntraced(function* (client: NotionClientService) {
  return Resource.entity({
    name: "agents",
    rowSchema: AgentSchema,
    version: "readAt",
    ...Struct.pick(yield* snapshot(agents(client), { interval: hourly }), ["check", "changes"]),
  });
});

// Sessions can change while a run reads them.
const lookBack = Duration.minutes(10);

const sessionsSince = (client: NotionClientService, from: Date) =>
  client
    .stream(AgentSessionSchema, {
      path: "/sessions/query",
      body: {
        filter: { property: "updated_at", timestamp: { on_or_after: from.toISOString() } },
        sorts: [{ property: "updated_at", direction: "ascending" }],
      },
    })
    .pipe(Stream.runCollect);

const changedSessions = (client: NotionClientService, cursor: string) =>
  Effect.gen(function* () {
    const now = yield* DateTime.nowAsDate;
    const from = DateTime.toDate(DateTime.subtractDuration(DateTime.makeUnsafe(cursor), lookBack));
    return { sessions: yield* sessionsSince(client, from), cursor: now.toISOString() };
  });

const sessionPages = <Row extends object>(
  client: NotionClientService,
  rows: (
    sessions: ReadonlyArray<typeof AgentSessionSchema.Type>,
  ) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) => ({
  check: client
    .page(AgentSessionSchema, { path: "/sessions/query", body: { page_size: 1 } }, Option.none())
    .pipe(
      Effect.flatMap(({ items }) => rows(items)),
      Effect.asVoid,
    ),
  backfill: Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      client
        .page(
          AgentSessionSchema,
          {
            path: "/sessions/query",
            body: {
              filter: { property: "created_at", timestamp: { on_or_before: String(cutoff) } },
              sorts: [{ property: "created_at", direction: "ascending" }],
            },
          },
          typeof pageCursor === "string" ? Option.some(pageCursor) : Option.none(),
        )
        .pipe(
          Effect.flatMap((page) =>
            rows(page.items).pipe(
              Effect.map((rows) => ({
                rows,
                hasMore: Option.isSome(page.next),
                ...Option.match(page.next, {
                  onNone: () => ({}),
                  onSome: (nextPageCursor) => ({ nextPageCursor }),
                }),
              })),
            ),
          ),
        ),
  }),
  changes: Fetch.changes({
    cursor: Cursor.isoDateTime(),
    interval: changesInterval,
    fetch: ({ cursor }) =>
      changedSessions(client, String(cursor)).pipe(
        Effect.flatMap(({ sessions, cursor }) =>
          rows(sessions).pipe(Effect.map((rows) => ({ rows, cursor }))),
        ),
      ),
  }),
});

export const makeAgentSessions = (client: NotionClientService) =>
  Resource.entity({
    name: "agent_sessions",
    rowSchema: AgentSessionSchema,
    version: "updated_at",
    ...sessionPages(client, Effect.succeed),
  });

const eventsOf = (client: NotionClientService, sessions: ReadonlyArray<{ readonly id: string }>) =>
  Effect.forEach(
    sessions,
    ({ id }) =>
      client
        .stream(AgentSessionEventSchema, { path: `/sessions/${id}/events/query`, body: {} })
        .pipe(Stream.runCollect),
    { concurrency },
  ).pipe(Effect.map((events) => events.flat()));

export const makeAgentSessionEvents = (client: NotionClientService) =>
  Resource.entity({
    name: "agent_session_events",
    rowSchema: AgentSessionEventSchema,
    version: "created_at",
    ...sessionPages(client, (sessions) => eventsOf(client, sessions)),
  });
