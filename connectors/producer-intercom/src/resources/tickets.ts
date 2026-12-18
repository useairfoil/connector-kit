import { type ConnectorError, Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { Array as Arr, Effect, Option, Schema } from "effect";

import type { IntercomClientService } from "../client/client";

import { WebhookTargetSchema } from "../schemas/shared";
import { TicketApi, TicketPartApi, TicketPartSchema, TicketSchema } from "../schemas/tickets";
import { changedSince, changesInterval, concurrency, type Search, searchPages } from "./shared";

const ticketSearch: Search<typeof TicketApi.Type> = {
  path: "/tickets/search",
  key: "tickets",
  item: TicketApi,
};

const TicketParts = Schema.Struct({
  ticket_parts: Schema.Struct({ ticket_parts: Schema.Array(TicketPartApi) }),
});

export const makeTickets = (client: IntercomClientService) => {
  const partsOf = (id: string) =>
    client.find(TicketParts, `/tickets/${id}`).pipe(
      Effect.map((found) =>
        Option.match(found, {
          onNone: () => [],
          onSome: (ticket) =>
            ticket.ticket_parts.ticket_parts.map((part) => ({ ...part, ticket_id: id })),
        }),
      ),
    );
  const partsOfAll = (tickets: ReadonlyArray<{ readonly id: string }>) =>
    Effect.forEach(tickets, (ticket) => partsOf(ticket.id), { concurrency }).pipe(
      Effect.map(Arr.flatten),
    );

  const changedRows = <Row extends object>(
    rows: (
      tickets: ReadonlyArray<typeof TicketApi.Type>,
    ) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
  ) =>
    Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        changedSince(client, ticketSearch, cursor).pipe(
          Effect.flatMap(({ items, cursor }) =>
            Effect.map(rows(items), (rows) => ({ rows, cursor })),
          ),
        ),
    });

  const firstTicket = client
    .search(TicketApi, ticketSearch.path, {
      key: ticketSearch.key,
      query: { field: "updated_at", operator: ">", value: 0 },
      sortBy: "updated_at",
    })
    .pipe(Effect.map(({ items }) => items.slice(0, 1)));

  const Tickets = Resource.entity({
    name: "tickets",
    rowSchema: TicketSchema,
    version: "updated_at",
    check: Effect.asVoid(firstTicket),
    backfill: searchPages(client, ticketSearch, Effect.succeed),
    changes: changedRows((tickets) => Effect.succeed(tickets)),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) =>
        client.find(TicketApi, `/tickets/${payload.id}`).pipe(Effect.map(Option.toArray)),
    },
  });

  const Parts = Resource.entity({
    name: "ticket_parts",
    rowSchema: TicketPartSchema,
    version: "updated_at",
    check: firstTicket.pipe(Effect.flatMap(partsOfAll), Effect.asVoid),
    backfill: searchPages(client, ticketSearch, partsOfAll),
    changes: changedRows(partsOfAll),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) => partsOf(payload.id),
    },
  });

  return [Tickets, Parts] as const;
};
