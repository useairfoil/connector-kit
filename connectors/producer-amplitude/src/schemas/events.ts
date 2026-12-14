import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema, SchemaTransformation } from "effect";

import { field, Long, maybe, Properties } from "./shared";

/** Export times: UTC as `YYYY-MM-DD HH:mm:ss.SSSSSS`, without a zone. */
const Time = Schema.String.pipe(
  Schema.decodeTo(
    Schema.Date,
    SchemaTransformation.transform({
      decode: (text) => new Date(`${text.replace(" ", "T")}Z`),
      encode: (date) => date.toISOString().replace("T", " ").replace("Z", ""),
    }),
  ),
);

const text = (description: string) => maybe(Schema.String, description);

export const EventSchema = Schema.Struct({
  uuid: field(Schema.String, "Unique ID Amplitude gives each stored event."),
  event_type: field(Schema.String, "Event name."),
  event_time: field(Time, "When the event happened, from the client time adjusted for clock skew."),
  server_upload_time: field(
    Time,
    "When Amplitude got the event. The export picks events by this hour, so it is the version.",
  ),
  server_received_time: field(Time, "When Amplitude's servers received the request."),
  client_event_time: field(Time, "Event time on the client's clock."),
  client_upload_time: field(Time, "Upload time on the client's clock."),
  processed_time: field(Time, "When Amplitude processed the event."),
  insert_id: text("`$insert_id`, set by the sender to drop duplicates."),
  user_id: text("User ID set by the app."),
  device_id: text("Device ID."),
  amplitude_id: field(
    Long,
    "Amplitude's user ID at ingest. Older events keep it after users merge.",
  ),
  session_id: maybe(Long, "Session start time in Unix milliseconds. `-1` is no session."),
  event_id: maybe(Long, "Counter of the user's events."),
  app: field(Long, "Project ID."),
  platform: text("Platform, such as `Web` or `iOS`."),
  os_name: text("OS or browser name."),
  os_version: text("OS or browser version."),
  device_type: text("Device type."),
  device_family: text("Device family."),
  device_brand: text("Device brand."),
  device_manufacturer: text("Device maker."),
  device_model: text("Device model."),
  device_carrier: text("Mobile carrier."),
  country: text("Country, from the IP."),
  region: text("Region, from the IP."),
  city: text("City, from the IP."),
  dma: text("Designated market area, from the IP."),
  language: text("Language."),
  location_lat: maybe(Schema.Finite, "Latitude sent by the device."),
  location_lng: maybe(Schema.Finite, "Longitude sent by the device."),
  ip_address: text("IP address."),
  library: text("SDK that sent the event."),
  version_name: text("App version."),
  start_version: text("App version the user first used."),
  paying: text("`true` once the user has sent revenue."),
  user_creation_time: maybe(Time, "When Amplitude first saw the user."),
  amplitude_attribution_ids: text("Attribution IDs."),
  event_properties: field(Properties, "Event properties. Values that aren't text are JSON."),
  user_properties: field(
    Properties,
    "User properties at the event. Values that aren't text are JSON.",
  ),
  group_properties: field(
    Properties,
    "Group properties at the event. Values that aren't text are JSON.",
  ),
  groups: field(Properties, "Groups of the user, by group type. Values that aren't text are JSON."),
})
  .pipe(Schema.encodeKeys({ insert_id: "$insert_id" }))
  .annotate({ description: "Amplitude events from the raw export, one row per event." })
  .pipe(Iceberg.identifier("uuid"));

export type Event = Schema.Schema.Type<typeof EventSchema>;
