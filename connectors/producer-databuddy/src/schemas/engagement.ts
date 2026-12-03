import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { anonymousId, eventFields, field, path, sessionId } from "./shared";

const count = (description: string) => field(Schema.Int, description);
const target = (description: string) =>
  field(Schema.String, `${description} Empty when there was none.`);

export const EngagementSchema = Schema.Struct({
  ...eventFields,
  anonymous_id: anonymousId,
  session_id: sessionId,
  path,
  device_type: field(Schema.String, "mobile, desktop, or tablet. Empty when unknown."),
  browser_name: field(Schema.String, "Browser name."),
  country: field(Schema.String, "Country name, or its ISO code when the edge sent one."),
  page_index: count("Position of the page view in the visit, from 1."),
  exit_type: field(Schema.String, "spa for a route change, unload when the tab closed or left."),
  time_on_page: count("Seconds on the page."),
  active_time: count("Seconds the tab was visible and focused."),
  time_to_first_interaction: count("Milliseconds to the first click, key, or scroll. 0 if none."),
  max_scroll_depth: count("Deepest scroll, from 0 to 100."),
  scroll_count: count("Scrolls."),
  click_count: count("Clicks."),
  key_count: count("Key presses."),
  interaction_count: count("Pointer, key, and scroll events."),
  copy_count: count("Copies."),
  rage_click_count: count("Bursts of fast clicks on an element that didn't respond."),
  dead_click_count: count("Clicks on controls that didn't respond within 2.5 seconds."),
  rage_click_target: target("Last rage-clicked element, as tag[:role]:label."),
  dead_click_target: target("Last dead-clicked control, as tag[:role]:label."),
  form_field_count: count("Form fields focused."),
  form_submit_count: count("Form submits."),
  last_form_field: target("Last focused form field."),
  form_abandoned: field(Schema.BooleanFromBit, "Whether fields were touched and not submitted."),
  error_count: count("JavaScript errors on the page view."),
})
  .pipe(Schema.encodeKeys({ id: "row_id" }))
  .annotate({
    description: "Databuddy engagement per page view, written when the visitor leaves the page.",
  })
  .pipe(Iceberg.identifier("id"));

export type Engagement = Schema.Schema.Type<typeof EngagementSchema>;
