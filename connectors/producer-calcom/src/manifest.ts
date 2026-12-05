import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const CalcomConfigDef = Manifest.defineConfig({
  apiKey: Manifest.secret({
    runtimeKey: "CALCOM_API_KEY",
    description:
      "Cal.com API key, from Settings > Developer > API keys. It starts with `cal_live_`.",
  }),
  apiBaseUrl: Manifest.string({
    runtimeKey: "CALCOM_API_URL",
    description: "Cal.com API URL. Use `https://api.cal.eu` for the EU, or your own server.",
    default: "https://api.cal.com",
  }),
  scope: Manifest.select({
    runtimeKey: "CALCOM_SCOPE",
    description:
      "`user` reads what the key's user can see. `organization` reads the whole organization and needs an org admin key.",
    values: ["user", "organization"],
    default: "user",
  }),
});

export type CalcomConfig = Manifest.ConfigValuesOf<typeof CalcomConfigDef>;

const resource = (name: string, capabilities: ReadonlyArray<"backfill" | "changes">) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const polled = ["backfill", "changes"] as const;
const snapshot = ["changes"] as const;

export const manifest = Manifest.define({
  name: "producer-calcom",
  title: "Cal.com",
  config: CalcomConfigDef.spec,
  resources: [
    resource("bookings", polled),
    resource("event_types", snapshot),
    resource("schedules", snapshot),
    resource("out_of_office", snapshot),
    resource("users", snapshot),
    resource("teams", snapshot),
    resource("team_memberships", snapshot),
    resource("workflows", snapshot),
    resource("contacts", snapshot),
    resource("contact_tags", snapshot),
    resource("calendars", snapshot),
    resource("conferencing_apps", snapshot),
    resource("events", snapshot),
    resource("event_registrations", snapshot),
    resource("attributes", snapshot),
    resource("routing_forms", snapshot),
    resource("routing_form_responses", polled),
    resource("booking_references", polled),
    resource("video_sessions", polled),
    resource("video_recordings", polled),
    resource("event_type_history", snapshot),
    resource("webhooks", snapshot),
  ],
});
