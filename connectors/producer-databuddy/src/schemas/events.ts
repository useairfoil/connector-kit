import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { anonymousId, eventFields, field, ProfileId, sessionId, StringMap } from "./shared";

const text = (description: string) => field(Schema.NullOr(Schema.String), description);

export const EventSchema = Schema.Struct({
  ...eventFields,
  event_name: field(Schema.String, "Event type. Page views are `screen_view`."),
  anonymous_id: anonymousId,
  session_id: sessionId,
  profile_id: field(ProfileId, "Your user ID from `identify()`. Null when anonymous."),
  path: field(Schema.String, "Page URL."),
  referrer: text("Referrer URL."),
  browser_name: text("Browser name."),
  os_name: text("Operating system name."),
  device_type: text("mobile, desktop, or tablet. Empty when unknown."),
  country: text("Country name, or its ISO code when the edge sent one."),
  region: text("State or province."),
  city: text("City."),
  utm_source: text("UTM source."),
  utm_medium: text("UTM medium."),
  utm_campaign: text("UTM campaign."),
  utm_term: text("UTM term."),
  utm_content: text("UTM content."),
  time_on_page: field(Schema.NullOr(Schema.Finite), "Seconds on the page."),
  scroll_depth: field(Schema.NullOr(Schema.Finite), "Deepest scroll, from 0 to 100."),
  property_keys: field(Schema.Array(Schema.String), "Names of the event's properties."),
  groups: field(StringMap, "Group keys from `group()`, by group type, such as company."),
})
  .pipe(Schema.encodeKeys({ id: "row_id" }))
  .annotate({ description: "Databuddy page views and tracker events, one row per event." })
  .pipe(Iceberg.identifier("id"));

export type Event = Schema.Schema.Type<typeof EventSchema>;
