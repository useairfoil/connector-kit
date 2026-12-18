import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { anonymousId, eventFields, field, path, sessionId } from "./shared";

export const WebVitalSchema = Schema.Struct({
  ...eventFields,
  anonymous_id: anonymousId,
  session_id: sessionId,
  path,
  metric_name: field(Schema.String, "FCP, LCP, CLS, INP, TTFB, or FPS."),
  metric_value: field(
    Schema.Finite,
    "Milliseconds for FCP, LCP, INP, and TTFB. A score for CLS, frames a second for FPS.",
  ),
})
  .pipe(Schema.encodeKeys({ id: "row_id" }))
  .annotate({ description: "Databuddy Core Web Vitals, one row per measurement." })
  .pipe(Iceberg.identifier("id"));

export type WebVital = Schema.Schema.Type<typeof WebVitalSchema>;
