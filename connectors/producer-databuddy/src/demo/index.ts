import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { CustomEventSchema } from "../schemas/custom-events";
import { EngagementSchema } from "../schemas/engagement";
import { ErrorSchema } from "../schemas/errors";
import { EventSchema } from "../schemas/events";
import { OutgoingLinkSchema } from "../schemas/outgoing-links";
import { WebVitalSchema } from "../schemas/web-vitals";
import { WebsiteSchema } from "../schemas/websites";
import { setupRows } from "./setup";
import { visitRows } from "./visits";

export const demo = Demo.define({
  name: "producer-databuddy",
  setup: {
    tables: [Demo.table({ name: "websites", rowSchema: WebsiteSchema, version: "version" })],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({ name: "events", rowSchema: EventSchema, version: "version" }),
      Demo.table({ name: "custom_events", rowSchema: CustomEventSchema, version: "version" }),
      Demo.table({ name: "engagement", rowSchema: EngagementSchema, version: "version" }),
      Demo.table({ name: "errors", rowSchema: ErrorSchema, version: "version" }),
      Demo.table({ name: "web_vitals", rowSchema: WebVitalSchema, version: "version" }),
      Demo.table({ name: "outgoing_links", rowSchema: OutgoingLinkSchema, version: "version" }),
    ],
    rows: visitRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
