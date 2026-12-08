import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { campaignRows } from "./campaign";
import { setupRows } from "./setup";
import { groupTables, setupTables } from "./tables";

export const demo = Demo.define({
  name: "producer-mailchimp",
  setup: { tables: setupTables, rows: setupRows },
  group: { tables: groupTables, rows: campaignRows },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
