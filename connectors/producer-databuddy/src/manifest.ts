import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const DatabuddyConfigDef = Manifest.defineConfig({
  apiKey: Manifest.secret({
    runtimeKey: "DATABUDDY_API_KEY",
    description:
      "Organization API key with the `read:data` scope. Every website it can read is synced.",
  }),
  startDate: Manifest.optional(
    Manifest.date({
      runtimeKey: "DATABUDDY_START_DATE",
      description: "First day to backfill, in UTC. Defaults to all history.",
    }),
  ),
  lookbackHours: Manifest.number({
    runtimeKey: "DATABUDDY_LOOKBACK_HOURS",
    description: "Hours read again on each run, for events that arrive late.",
    integer: true,
    minimum: 1,
    default: 2,
  }),
});

export type DatabuddyConfig = Manifest.ConfigValuesOf<typeof DatabuddyConfigDef>;

const capabilities = ["backfill", "changes"] as const;

export const manifest = Manifest.define({
  name: "producer-databuddy",
  title: "Databuddy",
  config: DatabuddyConfigDef.spec,
  resources: [
    {
      name: "websites",
      description: Iceberg.resolveDescription(tableSchemas.websites),
      capabilities,
    },
    {
      name: "events",
      description: Iceberg.resolveDescription(tableSchemas.events),
      capabilities,
    },
    {
      name: "custom_events",
      description: Iceberg.resolveDescription(tableSchemas.custom_events),
      capabilities,
    },
    {
      name: "engagement",
      description: Iceberg.resolveDescription(tableSchemas.engagement),
      capabilities,
    },
    {
      name: "errors",
      description: Iceberg.resolveDescription(tableSchemas.errors),
      capabilities,
    },
    {
      name: "web_vitals",
      description: Iceberg.resolveDescription(tableSchemas.web_vitals),
      capabilities,
    },
    {
      name: "outgoing_links",
      description: Iceberg.resolveDescription(tableSchemas.outgoing_links),
      capabilities,
    },
  ],
});
