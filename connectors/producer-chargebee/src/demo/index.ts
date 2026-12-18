import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { customerRows } from "./customer";
import { setupRows } from "./setup";
import { groupTables, setupTables } from "./tables";

export const demo = Demo.define({
  name: "producer-chargebee",
  setup: { tables: setupTables, rows: setupRows },
  group: { tables: groupTables, rows: customerRows, groupsPerChunk: 100 },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
