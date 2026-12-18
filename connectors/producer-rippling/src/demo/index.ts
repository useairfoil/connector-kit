import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { setupRows } from "./setup";
import { groupTables, setupTables } from "./shared";
import { workerRows } from "./workers";

export const demo = Demo.define({
  name: "producer-rippling",
  setup: { tables: setupTables, rows: setupRows },
  group: { tables: groupTables, rows: workerRows },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
