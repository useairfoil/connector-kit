import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const IcsConfigDef = Manifest.defineConfig({
  calendarUrls: Manifest.secret({
    runtimeKey: "ICS_CALENDAR_URLS",
    description:
      "iCalendar feed URLs, split by new lines or commas. `webcal://` works too. Private feed URLs hold a token, so treat them as passwords.",
    multiline: true,
  }),
});

export type IcsConfig = Manifest.ConfigValuesOf<typeof IcsConfigDef>;

export const manifest = Manifest.define({
  name: "producer-ics",
  title: "iCalendar",
  config: IcsConfigDef.spec,
  resources: [
    {
      name: "calendars",
      description: Iceberg.resolveDescription(tableSchemas.calendars),
      capabilities: ["changes"],
    },
    {
      name: "events",
      description: Iceberg.resolveDescription(tableSchemas.events),
      capabilities: ["changes"],
    },
  ],
});
