// Shapes from the Databuddy API docs: https://www.databuddy.cc/docs/api/sql

export const websiteId = "6f1c2a9e-3b7d-4e58-9a0c-2d4f8b1e7c35";

export const websitesResponse = {
  success: true,
  websites: [
    {
      id: websiteId,
      name: "Acme",
      domain: "acme.example.com",
      isPublic: false,
      createdAt: "2025-11-04T09:12:44.512Z",
    },
  ],
  total: 1,
};

export const sqlResponse = (rows: ReadonlyArray<Record<string, unknown>>, truncated = false) => ({
  columns: [],
  rows,
  truncated,
  elapsedMs: 12,
});

/** An `analytics.events` row as the SQL returns it. 64-bit integers are strings. */
export const eventRow = (time: string, rowId: string) => ({
  website_id: websiteId,
  version: String(Date.parse(time)),
  event_name: "screen_view",
  anonymous_id: "anon_4c0f3e9a-8f0b-4f6e-a1d2-6b5c9e2f7a10",
  session_id: "sess_9b2e7d14-3c5a-4a8f-b6e1-2f0d8c7a5e93",
  profile_id: "",
  path: "/pricing",
  referrer: "https://www.google.com/",
  browser_name: "Chrome",
  os_name: "macOS",
  device_type: "desktop",
  country: "Germany",
  region: "Berlin",
  city: "Berlin",
  utm_source: null,
  utm_medium: null,
  utm_campaign: null,
  utm_term: null,
  utm_content: null,
  time_on_page: 42.5,
  scroll_depth: 80,
  property_keys: [],
  groups: { company: "org_12" },
  row_id: rowId,
});

export const customEventRow = (time: string, rowId: string) => ({
  website_id: websiteId,
  version: String(Date.parse(time)),
  event_name: "plan_selected",
  anonymous_id: null,
  session_id: null,
  profile_id: "user_42",
  property_keys: ["plan", "interval"],
  flag_key: null,
  flag_variant: null,
  flag_value: null,
  groups: {},
  row_id: rowId,
});
