import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { companyRows } from "./companies";
import { setupRows } from "./setup";
import { groupTables, setupTables } from "./shared";

export const demo = Demo.define({
  name: "producer-attio",
  setup: { tables: setupTables, rows: setupRows },
  group: { tables: groupTables, rows: companyRows },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
