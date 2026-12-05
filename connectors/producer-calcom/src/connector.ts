import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { CalcomConfig } from "./manifest";

import * as CalcomClient from "./client/client";
import { manifest } from "./manifest";
import { makeCalendars, makeConferencingApps } from "./resources/apps";
import { makeBookings } from "./resources/bookings";
import { makeEventRegistrations, makeEvents } from "./resources/events";
import {
  makeContacts,
  makeContactTags,
  makeTeamMemberships,
  makeTeams,
  makeUsers,
} from "./resources/people";
import { makeAttributes, makeRoutingFormResponses, makeRoutingForms } from "./resources/routing";
import {
  makeEventTypeHistory,
  makeEventTypes,
  makeOutOfOffice,
  makeSchedules,
  makeWebhooks,
  makeWorkflows,
} from "./resources/scheduling";
import { makeContext } from "./resources/shared";
import { makeBookingReferences, makeVideoRecordings, makeVideoSessions } from "./resources/video";
export { CalcomConfigDef, manifest } from "./manifest";
export type { CalcomConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (config: Pick<CalcomConfig, "scope">) {
  const context = yield* makeContext(yield* CalcomClient.CalcomClient, config.scope);

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      makeBookings(context),
      yield* makeEventTypes(context),
      yield* makeSchedules(context),
      yield* makeOutOfOffice(context),
      yield* makeUsers(context),
      yield* makeTeams(context),
      yield* makeTeamMemberships(context),
      yield* makeWorkflows(context),
      yield* makeContacts(context),
      yield* makeContactTags(context),
      yield* makeCalendars(context),
      yield* makeConferencingApps(context),
      yield* makeEvents(context),
      yield* makeEventRegistrations(context),
      yield* makeAttributes(context),
      yield* makeRoutingForms(context),
      makeRoutingFormResponses(context),
      makeBookingReferences(context),
      makeVideoSessions(context),
      makeVideoRecordings(context),
      yield* makeEventTypeHistory(context),
      yield* makeWebhooks(context),
    ],
  });
});

export type CalcomConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class CalcomConnector extends Context.Service<CalcomConnector, CalcomConnectorRuntime>()(
  "@useairfoil/producer-calcom/CalcomConnector",
) {}

export const layer = (config: CalcomConfig) =>
  Layer.effect(CalcomConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "calcom" })),
  ).pipe(Layer.provide(CalcomClient.layer(config)));

export const layerConfig = (config: Config.Wrap<CalcomConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
