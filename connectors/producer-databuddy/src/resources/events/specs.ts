import type { CustomEvent } from "../../schemas/custom-events";
import type { Engagement } from "../../schemas/engagement";
import type { ErrorRow } from "../../schemas/errors";
import type { Event } from "../../schemas/events";
import type { OutgoingLink } from "../../schemas/outgoing-links";
import type { WebVital } from "../../schemas/web-vitals";
import type { EventSpec } from "./spec";

import { CustomEventSchema } from "../../schemas/custom-events";
import { EngagementSchema } from "../../schemas/engagement";
import { ErrorSchema } from "../../schemas/errors";
import { EventSchema } from "../../schemas/events";
import { OutgoingLinkSchema } from "../../schemas/outgoing-links";
import { WebVitalSchema } from "../../schemas/web-vitals";

const pageSize = 10_000;

export const events: EventSpec<Event> = {
  name: "events",
  table: "analytics.events",
  websiteColumn: "client_id",
  timeColumn: "time",
  columns: [
    "event_name",
    "anonymous_id",
    "session_id",
    "profile_id",
    "path",
    "referrer",
    "browser_name",
    "os_name",
    "device_type",
    "country",
    "region",
    "city",
    "utm_source",
    "utm_medium",
    "utm_campaign",
    "utm_term",
    "utm_content",
    "time_on_page",
    "scroll_depth",
  ],
  collections: ["property_keys", "groups"],
  pageSize,
  rowSchema: EventSchema,
};

export const customEvents: EventSpec<CustomEvent> = {
  name: "custom_events",
  table: "analytics.custom_events",
  websiteColumn: "website_id",
  timeColumn: "timestamp",
  columns: [
    "event_name",
    "anonymous_id",
    "session_id",
    "profile_id",
    "flag_key",
    "flag_variant",
    "flag_value",
  ],
  collections: ["property_keys", "groups"],
  pageSize,
  rowSchema: CustomEventSchema,
};

export const engagement: EventSpec<Engagement> = {
  name: "engagement",
  table: "analytics.engagement_spans",
  websiteColumn: "client_id",
  timeColumn: "timestamp",
  columns: [
    "anonymous_id",
    "session_id",
    "path",
    "device_type",
    "browser_name",
    "country",
    "page_index",
    "exit_type",
    "time_on_page",
    "active_time",
    "time_to_first_interaction",
    "max_scroll_depth",
    "scroll_count",
    "click_count",
    "key_count",
    "interaction_count",
    "copy_count",
    "rage_click_count",
    "dead_click_count",
    "rage_click_target",
    "dead_click_target",
    "form_field_count",
    "form_submit_count",
    "last_form_field",
    "form_abandoned",
    "error_count",
  ],
  pageSize,
  rowSchema: EngagementSchema,
};

export const errors: EventSpec<ErrorRow> = {
  name: "errors",
  table: "analytics.error_spans",
  websiteColumn: "client_id",
  timeColumn: "timestamp",
  columns: [
    "anonymous_id",
    "session_id",
    "path",
    "error_type",
    "message",
    "filename",
    "lineno",
    "colno",
    "stack",
  ],
  // Stacks and messages can be long.
  pageSize: 2_000,
  rowSchema: ErrorSchema,
};

export const webVitals: EventSpec<WebVital> = {
  name: "web_vitals",
  table: "analytics.web_vitals_spans",
  websiteColumn: "client_id",
  timeColumn: "timestamp",
  columns: ["anonymous_id", "session_id", "path", "metric_name", "metric_value"],
  pageSize,
  rowSchema: WebVitalSchema,
};

export const outgoingLinks: EventSpec<OutgoingLink> = {
  name: "outgoing_links",
  table: "analytics.outgoing_links",
  websiteColumn: "client_id",
  timeColumn: "timestamp",
  columns: ["anonymous_id", "session_id", "href", "text"],
  pageSize,
  rowSchema: OutgoingLinkSchema,
};
