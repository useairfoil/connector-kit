import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  CalendarSchema,
  ConferencingAppFields,
  ConferencingAppSchema,
  ConnectedCalendarsSchema,
} from "../schemas/apps";
import { type ResourceContext, snapshot } from "./shared";

const ConferencingAppApiSchema = Schema.Struct(ConferencingAppFields);

/** One row per calendar of each connected account. */
export const makeCalendars = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  const read = client.one(ConnectedCalendarsSchema, "/v2/calendars").pipe(
    Effect.map(({ connectedCalendars, destinationCalendar }) =>
      connectedCalendars.flatMap((account) =>
        (account.calendars ?? []).map((calendar) => ({
          id: `${account.credentialId}:${calendar.externalId}`,
          credentialId: account.credentialId,
          integration: account.integration.slug,
          externalId: calendar.externalId,
          name: calendar.name,
          email: calendar.email,
          primary: calendar.primary,
          readOnly: calendar.readOnly,
          isSelected: calendar.isSelected,
          isDestination:
            destinationCalendar?.externalId === calendar.externalId &&
            destinationCalendar.credentialId === account.credentialId,
        })),
      ),
    ),
  );
  return Resource.entity({
    name: "calendars",
    rowSchema: CalendarSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeConferencingApps = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "conferencing_apps",
    rowSchema: ConferencingAppSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(ConferencingAppApiSchema, "/v2/conferencing"))),
  });
});
