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

import { demo } from "./demo";
import { GoogleAnalyticsConnector } from "./index";
import { tableSchemas } from "./tables";

const ConnectorLayer = GoogleAnalyticsConnector.layerConfig(
  GoogleAnalyticsConnector.GoogleAnalyticsConfigDef.config,
);
const TelemetryLayer = Telemetry.layerOtlp();
const PostgresLayer = PgClient.layerConfig({
  url: Config.schema(
    Schema.Redacted(Schema.NonEmptyString),
    RuntimeConfig.PlatformRuntimeKey.postgresConnectionString,
  ),
  maxConnections: Config.succeed(2),
  connectTimeout: Config.succeed("5 seconds"),
  applicationName: Config.succeed("airfoil-producer-google-analytics"),
});
const StateStoreLayer = StateStore.layerSql().pipe(Layer.provide(PostgresLayer));

export const startCommand = Command.make("start", {}, () =>
  Effect.gen(function* () {
    const port = yield* RuntimeConfig.httpPort;
    const entrypoint = yield* GoogleAnalyticsConnector.GoogleAnalyticsConnector;

    return yield* ConnectorApp.start(entrypoint, { port }).pipe(
      Effect.provide(Ingestor.layerArrowFlightConfig(entrypoint)),
    );
  }).pipe(
    Effect.annotateLogs({ component: "google-analytics" }),
    Effect.provide(Layer.mergeAll(StateStoreLayer, ConnectorLayer, TelemetryLayer)),
    Effect.provide(RuntimeConfig.layerHosted()),
    Effect.provide(Logger.layer([Logger.consoleLogFmt])),
  ),
).pipe(Command.withDescription("Run the connector"));

export const checkCommand = ConnectorApp.makeCheckCommand(
  GoogleAnalyticsConnector.GoogleAnalyticsConnector.pipe(
    Effect.map((connector) => connector.resources),
    Effect.provide(ConnectorLayer),
  ),
);

export const deleteTablesCommand = ConnectorApp.makeDeleteTablesCommand(tableSchemas).pipe(
  Command.provide(StateStoreLayer),
  Command.provide(RuntimeConfig.layerHosted()),
);

export const startDemoCommand = ConnectorApp.makeStartDemoCommand(demo).pipe(
  Command.provide(StateStoreLayer),
  Command.provide(RuntimeConfig.layerHosted()),
);
