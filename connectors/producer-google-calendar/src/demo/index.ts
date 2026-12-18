import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { AclRuleSchema } from "../schemas/acl";
import { CalendarSchema } from "../schemas/calendars";
import { ColorSchema } from "../schemas/colors";
import { EventInstanceSchema, EventSchema } from "../schemas/events";
import { SettingSchema } from "../schemas/settings";
import { calendarRows } from "./calendar";
import { setupRows } from "./setup";

export const demo = Demo.define({
  name: "producer-google-calendar",
  setup: {
    tables: [
      Demo.table({ name: "settings", rowSchema: SettingSchema, version: "readAt" }),
      Demo.table({ name: "colors", rowSchema: ColorSchema, version: "readAt" }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({ name: "calendars", rowSchema: CalendarSchema, version: "readAt" }),
      Demo.table({ name: "acl_rules", rowSchema: AclRuleSchema, version: "readAt" }),
      Demo.table({ name: "events", rowSchema: EventSchema, version: "version" }),
      Demo.table({ name: "event_instances", rowSchema: EventInstanceSchema, version: "version" }),
    ],
    rows: calendarRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
