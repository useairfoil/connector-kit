import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const GoogleCalendarConfigDef = Manifest.defineConfig({
  clientId: Manifest.string({
    runtimeKey: "GOOGLE_CALENDAR_CLIENT_ID",
    description: "OAuth client ID of the Google Cloud app.",
  }),
  clientSecret: Manifest.secret({
    runtimeKey: "GOOGLE_CALENDAR_CLIENT_SECRET",
    description: "OAuth client secret of the Google Cloud app.",
  }),
  refreshToken: Manifest.secret({
    runtimeKey: "GOOGLE_CALENDAR_REFRESH_TOKEN",
    description: "Refresh token of the Google account, with the read-only Calendar scopes.",
  }),
  calendarIds: Manifest.optional(
    Manifest.string({
      runtimeKey: "GOOGLE_CALENDAR_IDS",
      placeholder: "primary, team@group.calendar.google.com",
      description:
        "Calendar IDs to read, split by commas. Leave empty to read every calendar in the account's list, new ones too.",
    }),
  ),
});

export type GoogleCalendarConfig = Manifest.ConfigValuesOf<typeof GoogleCalendarConfigDef>;

const capabilities = ["changes"] as const;

export const manifest = Manifest.define({
  name: "producer-google-calendar",
  title: "Google Calendar",
  config: GoogleCalendarConfigDef.spec,
  resources: [
    {
      name: "calendars",
      description: Iceberg.resolveDescription(tableSchemas.calendars),
      capabilities,
    },
    {
      name: "events",
      description: Iceberg.resolveDescription(tableSchemas.events),
      capabilities,
    },
    {
      name: "event_instances",
      description: Iceberg.resolveDescription(tableSchemas.event_instances),
      capabilities,
    },
    {
      name: "acl_rules",
      description: Iceberg.resolveDescription(tableSchemas.acl_rules),
      capabilities,
    },
    {
      name: "settings",
      description: Iceberg.resolveDescription(tableSchemas.settings),
      capabilities,
    },
    {
      name: "colors",
      description: Iceberg.resolveDescription(tableSchemas.colors),
      capabilities,
    },
  ],
});
