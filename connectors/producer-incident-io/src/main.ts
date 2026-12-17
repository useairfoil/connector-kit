#!/usr/bin/env node

import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Effect, Layer } from "effect";
import { Command } from "effect/cli";
import { FetchHttpClient } from "effect/http";

import packageJson from "../package.json";
import { createTableCommand, setupCommand } from "./create-table";
import { demoCommand } from "./demo";
import { sandboxCommand } from "./sandbox";
import {
  startCommand,
  startDemoCommand,
  webhookCommand,
  checkCommand,
  deleteTablesCommand,
} from "./start";

const BootstrapLayer = Layer.mergeAll(FetchHttpClient.layer, NodeServices.layer);

const program = Command.make("producer-incident-io", {}, () => Effect.void).pipe(
  Command.withSubcommands([
    setupCommand,
    deleteTablesCommand,
    startCommand,
    startDemoCommand,
    webhookCommand,
    checkCommand,
    sandboxCommand,
    createTableCommand,
    demoCommand,
  ]),
);

const cli = Command.run(program, { version: packageJson.version });

NodeRuntime.runMain(cli.pipe(Effect.provide(BootstrapLayer), Effect.scoped));
