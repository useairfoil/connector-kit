import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { setupRows } from "./setup";
import { surveyRows } from "./survey";
import { groupTables, setupTables } from "./tables";

export const demo = Demo.define({
  name: "producer-surveymonkey",
  setup: { tables: setupTables, rows: setupRows },
  group: { tables: groupTables, rows: surveyRows, groupsPerChunk: 50 },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
