import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  EventFields,
  EventRegistrationFields,
  EventRegistrationSchema,
  EventSchema,
} from "../schemas/events";
import { apiVersion, type ResourceContext, snapshot } from "./shared";

const EventApiSchema = Schema.Struct(EventFields);
const EventRegistrationApiSchema = Schema.Struct(EventRegistrationFields);

const cursor = { kind: "cursor", size: 250 } as const;
// Without `status`, the list has only confirmed guests.
const registrationStatuses = [
  "PENDING_APPROVAL",
  "WAITLISTED",
  "PENDING_PAYMENT",
  "PENDING_CONFIRMATION",
  "OFFER_EXPIRED",
  "CONFIRMED",
  "DECLINED",
  "CANCELLED",
  "RESERVED",
].join(",");

const readEvents = ({ client }: ResourceContext, path: string) =>
  client.list(EventApiSchema, path, { version: apiVersion.events, paging: cursor });

/**
 * The user's own and co-hosted events, plus every event of their teams. A
 * co-hosted team event is in both lists.
 */
const listEvents = (context: ResourceContext) =>
  Effect.gen(function* () {
    const own = yield* readEvents(context, "/v2/events");
    const ofTeams = yield* Effect.forEach(yield* context.teams, (team) =>
      readEvents(context, `/v2/teams/${team.id}/events`),
    );
    return [...new Map([...own, ...ofTeams.flat()].map((event) => [event.uuid, event])).values()];
  });

export const makeEvents = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "events",
    rowSchema: EventSchema,
    version: "readAt",
    ...(yield* snapshot(listEvents(context))),
  });
});

/** Guests of every event. Each read has them all, so a missing guest was deleted. */
export const makeEventRegistrations = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = Effect.gen(function* () {
    const lists = yield* Effect.forEach(yield* listEvents(context), (event) =>
      context.client
        .list(EventRegistrationApiSchema, `/v2/events/${event.uuid}/bookings`, {
          params: { status: registrationStatuses },
          paging: cursor,
        })
        .pipe(Effect.map((guests) => guests.map((guest) => ({ ...guest, eventUuid: event.uuid })))),
    );
    return lists.flat();
  });
  return Resource.entity({
    name: "event_registrations",
    rowSchema: EventRegistrationSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});
