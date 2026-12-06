import { Connector } from "@useairfoil/connector-kit";
import { Array as Arr, Config, Context, Effect, Layer, Option } from "effect";

import type { GoogleCalendarConfig } from "./manifest";

import * as GoogleCalendarClient from "./client/client";
import { manifest } from "./manifest";
import { makeAclRules } from "./resources/acl";
import { makeCalendars } from "./resources/calendars";
import { makeColors } from "./resources/colors";
import { makeEventInstances, makeEvents } from "./resources/events";
import { makeSettings } from "./resources/settings";
import { makeContext } from "./resources/shared";
export { GoogleCalendarConfigDef, manifest } from "./manifest";
export type { GoogleCalendarConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (
  config: Pick<GoogleCalendarConfig, "calendarIds">,
) {
  const calendarIds = config.calendarIds.pipe(
    Option.map((ids) =>
      ids
        .split(",")
        .map((id) => id.trim())
        .filter((id) => id !== ""),
    ),
    Option.filter((ids) => Arr.isReadonlyArrayNonEmpty(ids)),
  );
  const context = makeContext(
    yield* GoogleCalendarClient.GoogleCalendarClient,
    Option.getOrUndefined(calendarIds),
  );

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      makeCalendars(context),
      makeEvents(context),
      makeEventInstances(context),
      makeAclRules(context),
      makeSettings(context),
      makeColors(context),
    ],
  });
});

export type GoogleCalendarConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class GoogleCalendarConnector extends Context.Service<
  GoogleCalendarConnector,
  GoogleCalendarConnectorRuntime
>()("@useairfoil/producer-google-calendar/GoogleCalendarConnector") {}

export const layer = (config: GoogleCalendarConfig) =>
  Layer.effect(GoogleCalendarConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "google-calendar" })),
  ).pipe(Layer.provide(GoogleCalendarClient.layer(config)));

export const layerConfig = (config: Config.Wrap<GoogleCalendarConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
