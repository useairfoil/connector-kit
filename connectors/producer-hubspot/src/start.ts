import { PgClient } from "@effect/sql-pg";
import {
  ConnectorApp,
  Ingestor,
  RuntimeConfig,
  StateStore,
  Telemetry,
} from "@useairfoil/connector-kit";
import { Config, Effect, Layer, Logger, Schema } from "effect";
import { Command } from "effect/cli";

import * as HubSpotClient from "./client/client";
import { demo } from "./demo";
import { HubSpotConnector } from "./index";
import { HubSpotConnectionConfigDef, HubSpotWebhookConfigDef } from "./manifest";
import { tableSchemas } from "./tables";

const ConnectorLayer = HubSpotConnector.layerConfig(HubSpotConnector.HubSpotConfigDef.config);
const TelemetryLayer = Telemetry.layerOtlp();
const PostgresLayer = PgClient.layerConfig({
  url: Config.schema(
    Schema.Redacted(Schema.NonEmptyString),
    RuntimeConfig.PlatformRuntimeKey.postgresConnectionString,
  ),
  maxConnections: Config.succeed(2),
  connectTimeout: Config.succeed("5 seconds"),
  applicationName: Config.succeed("airfoil-producer-hubspot"),
});
const StateStoreLayer = StateStore.layerSql().pipe(Layer.provide(PostgresLayer));

export const startCommand = Command.make("start", {}, () =>
  Effect.gen(function* () {
    const port = yield* RuntimeConfig.httpPort;
    const entrypoint = yield* HubSpotConnector.HubSpotConnector;

    return yield* ConnectorApp.start(entrypoint, { port }).pipe(
      Effect.provide(Ingestor.layerArrowFlightConfig(entrypoint)),
    );
  }).pipe(
    Effect.annotateLogs({ component: "hubspot" }),
    Effect.provide(Layer.mergeAll(StateStoreLayer, ConnectorLayer, TelemetryLayer)),
    Effect.provide(RuntimeConfig.layerHosted()),
    Effect.provide(Logger.layer([Logger.consoleLogFmt])),
  ),
).pipe(Command.withDescription("Run the connector"));

const ConnectionLayer = HubSpotClient.layerConfig(HubSpotConnectionConfigDef.config);

export const webhookCommand = ConnectorApp.makeWebhookCommand(
  HubSpotWebhookConfigDef.config.pipe(
    Effect.flatMap(HubSpotConnector.webhooks),
    Effect.provide(ConnectionLayer),
  ),
);

export const checkCommand = ConnectorApp.makeCheckCommand(
  HubSpotConnector.resources.pipe(Effect.provide(ConnectionLayer)),
);

export const deleteTablesCommand = ConnectorApp.makeDeleteTablesCommand(tableSchemas).pipe(
  Command.provide(StateStoreLayer),
  Command.provide(RuntimeConfig.layerHosted()),
);

export const startDemoCommand = ConnectorApp.makeStartDemoCommand(demo).pipe(
  Command.provide(StateStoreLayer),
  Command.provide(RuntimeConfig.layerHosted()),
);
