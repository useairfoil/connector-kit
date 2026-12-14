import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, readAt } from "./shared";

/** Dashboard REST charts: one array of values per segment, one value per `xValues` entry. */
export const SeriesResponseSchema = Schema.Struct({
  data: Schema.Struct({
    xValues: Schema.Array(Schema.String),
    series: Schema.Array(Schema.Array(Schema.Number)),
  }),
});

/** Revenue LTV: per cohort day (`Dec 10`), `r{n}d` values with `count`, `paid` and `total_amount`. */
export const LtvResponseSchema = Schema.Struct({
  data: Schema.Struct({
    series: Schema.Array(
      Schema.Struct({
        values: Schema.Record(Schema.String, Schema.Record(Schema.String, Schema.Number)),
      }),
    ),
  }),
});

const date = field(Schema.String, "Day, `YYYY-MM-DD` in the project timezone.");

const reportReadAt = field(
  Schema.Date,
  "Time the connector read the row. Numbers for recent days change as late events arrive, so it is the version.",
);

export const DailyUsageSchema = Schema.Struct({
  date,
  active_users: field(Long, "Users with any event that day."),
  new_users: field(Long, "Users seen for the first time that day."),
  average_session_seconds: field(Schema.Finite, "Average session length, in seconds."),
  sessions_per_user: field(Schema.Finite, "Average sessions per active user."),
  readAt: reportReadAt,
})
  .annotate({ description: "Daily active and new users, and session numbers, from Amplitude." })
  .pipe(Iceberg.identifier("date"));

export type DailyUsage = Schema.Schema.Type<typeof DailyUsageSchema>;

export const DailyUserCompositionSchema = Schema.Struct({
  id: field(Schema.String, "`{date}:{property}:{value}`."),
  date,
  property: field(Schema.String, "Built-in user property, such as `country` or `platform`."),
  value: field(Schema.String, "Property value. `(none)` when users have none."),
  users: field(Long, "Users with that value that day."),
  readAt: reportReadAt,
})
  .annotate({
    description:
      "Users per day by each built-in user property the project tracks: version, country, city, region, DMA, language, platform, OS, device, start version and paying.",
  })
  .pipe(Iceberg.identifier("id"));

export type DailyUserComposition = Schema.Schema.Type<typeof DailyUserCompositionSchema>;

export const DailySessionLengthSchema = Schema.Struct({
  id: field(Schema.String, "`{date}:{bucket}`."),
  date,
  bucket: field(Schema.String, "Length range, such as `60s-180s`."),
  sessions: field(Long, "Sessions with a length in the range."),
  readAt: reportReadAt,
})
  .annotate({ description: "Sessions per day by length, in Amplitude's default buckets." })
  .pipe(Iceberg.identifier("id"));

export type DailySessionLength = Schema.Schema.Type<typeof DailySessionLengthSchema>;

export const ltvMetrics = ["arpu", "arppu", "total_revenue", "paying_users"] as const;

export const RevenueLtvSchema = Schema.Struct({
  id: field(Schema.String, "`{date}:{metric}`."),
  date: field(Schema.String, "Day the users were new, `YYYY-MM-DD` in the project timezone."),
  metric: field(
    Schema.Literals(ltvMetrics),
    "`arpu` (revenue per user), `arppu` (per paying user), `total_revenue` or `paying_users`.",
  ),
  days: field(
    Schema.Array(Schema.Finite),
    "Metric after 1, 2, ... days: `r1d` first. Amplitude gives up to 180 days.",
  ),
  users: field(Long, "New users that day (`count`)."),
  paying: field(Long, "Of them, users who paid (`paid`)."),
  total_amount: field(Schema.Finite, "Revenue from them so far."),
  readAt: reportReadAt,
})
  .annotate({ description: "Lifetime value of each day's new users, from Amplitude." })
  .pipe(Iceberg.identifier("id"));

export type RevenueLtv = Schema.Schema.Type<typeof RevenueLtvSchema>;

export const EventTotalFields = {
  id: field(Long, "Event type ID."),
  name: field(Schema.String, "Event name."),
  display: field(Schema.String, "Name shown in charts."),
  totals: field(Long, "Events so far this week."),
  hidden: field(Schema.Boolean, "Hidden from charts."),
  flow_hidden: field(Schema.Boolean, "Hidden from Pathfinder."),
  timeline_hidden: field(Schema.Boolean, "Hidden from user timelines."),
  deleted: field(Schema.Boolean, "Deleted in the event list."),
  non_active: field(Schema.Boolean, "Doesn't count a user as active."),
};

export const EventTotalSchema = Schema.Struct({ ...EventTotalFields, readAt })
  .annotate({
    description:
      "Every event type with this week's count, hidden ones too. A row whose `readAt` is older than the newest `readAt` is gone.",
  })
  .pipe(Iceberg.identifier("id"));

export type EventTotal = Schema.Schema.Type<typeof EventTotalSchema>;
