import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Id, Properties } from "./shared";

/** One line of `/export` with `time_in_ms=true`. Times are Unix milliseconds. */
export const ExportEventSchema = Schema.Struct({
  event: Schema.String,
  properties: Schema.StructWithRest(
    Schema.Struct({
      time: Schema.Number,
      // Mixpanel's own export sample has none, and `/track` doesn't require it.
      distinct_id: Schema.optional(Id),
      $insert_id: Schema.String,
      mp_processing_time_ms: Schema.Number,
    }),
    [Schema.Record(Schema.String, Schema.Json)],
  ),
});

export type ExportEvent = Schema.Schema.Type<typeof ExportEventSchema>;

const text = (description: string) => field(Schema.NullOr(Schema.String), description);

export const EventSchema = Schema.Struct({
  id: field(
    Schema.String,
    "`{time ms}:{$insert_id}:{event}`. Mixpanel counts rows with the same event, time, user and insert ID once. The user is left out, since merging users changes it.",
  ),
  event: field(Schema.String, "Event name."),
  time: field(
    Schema.Date,
    "When the event happened. Projects made before 2023 store it in the project timezone, not UTC.",
  ),
  distinct_id: field(
    Schema.NullOr(Schema.String),
    "Canonical user ID at read time. It can change after users are merged. Null when the event has none.",
  ),
  insert_id: field(Schema.String, "`$insert_id`, set by the sender or by Mixpanel."),
  processed_at: field(
    Schema.Date,
    "When Mixpanel ingested the event (`mp_processing_time_ms`). The newest duplicate wins.",
  ),
  device_id: text("`$device_id`, the anonymous device ID."),
  user_id: text("`$user_id`, the ID from `identify()`."),
  current_url: text("`$current_url`, the page URL."),
  city: text("`$city`, from the sender's IP."),
  region: text("`$region`, from the sender's IP."),
  country_code: text("`mp_country_code`, from the sender's IP."),
  os: text("`$os`."),
  browser: text("`$browser`."),
  lib: text("`mp_lib`, the SDK that sent the event."),
  properties: field(
    Properties,
    "Every event property by name, the ones above too. Values that aren't text are JSON.",
  ),
})
  .annotate({ description: "Mixpanel events from the raw export, one row per event." })
  .pipe(Iceberg.identifier("id"));

export type Event = Schema.Schema.Type<typeof EventSchema>;
