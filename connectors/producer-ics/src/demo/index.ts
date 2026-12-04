import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { CalendarSchema } from "../schemas/calendars";
import { EventSchema } from "../schemas/events";
import { calendarRows } from "./calendars";

export const demo = Demo.define({
  name: "producer-ics",
  setup: { tables: [], rows: () => ({}) },
  group: {
    tables: [
      Demo.table({ name: "calendars", rowSchema: CalendarSchema, version: "readAt" }),
      Demo.table({ name: "events", rowSchema: EventSchema, version: "readAt" }),
    ],
    rows: calendarRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
