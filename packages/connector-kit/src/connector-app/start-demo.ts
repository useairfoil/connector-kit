import { NodeHttpServer } from "@effect/platform-node";
import { Config, DateTime, Effect, Layer, Logger, Option } from "effect";
import { Command, Flag } from "effect/cli";
import { HttpRouter, type HttpServer, HttpServerResponse } from "effect/http";
import * as Observability from "effect/observability";
import { createServer } from "node:http";

import type { ConnectorDefinition } from "../core/types";
import type { ConnectorError } from "../errors";

import { Cursor } from "../core/builder";
import { run as runDemo, type DemoDefinition } from "../demo";
import { layerArrowFlightConfig } from "../ingestor/arrow-flight";
import { Ingestor } from "../ingestor/service";
import * as Metrics from "../metrics";
import * as RuntimeConfig from "../runtime-config";
import { StateStore } from "../state-store";
import { statusRoute } from "../status";
import * as Telemetry from "../telemetry";
import { demoFlags, parseSize } from "./demo";

export const startDemoFlags = {
  ...demoFlags,
  size: Flag.String("size").pipe(
    Flag.withFallbackConfig(Config.NonEmptyString(RuntimeConfig.PlatformRuntimeKey.demoSize)),
    Flag.withDefault(RuntimeConfig.PlatformRuntimeDefault.demoSize),
    Flag.filterMap(parseSize, () => "a size like 512kB, 128MB or 1.5GB"),
    Flag.withDescription(
      `Target demo size (e.g. 512kB, 128MB or 1.5GB, default: ${RuntimeConfig.PlatformRuntimeDefault.demoSize}). Falls back to ${RuntimeConfig.PlatformRuntimeKey.demoSize}`,
    ),
  ),
};

export type StartDemoOptions = {
  readonly port: number;
  readonly bytes: number;
  readonly seed?: number;
  readonly batchSize?: number;
  readonly now?: Date;
  readonly healthPath?: HttpRouter.PathInput;
  readonly metricsPath?: HttpRouter.PathInput | false;
  readonly statusPath?: HttpRouter.PathInput | false;
  readonly disableHttpLogger?: boolean;
};

type RunDemoServerOptions = Omit<StartDemoOptions, "port">;

/**
 * Runs demo ingestion for bound tables while serving health, status and metrics.
 * Persists backfill state in StateStore so restarts skip already-completed runs.
 */
export const runDemoServer = (
  demo: DemoDefinition,
  options: RunDemoServerOptions,
): Effect.Effect<void, ConnectorError, StateStore | Ingestor | HttpServer.HttpServer> =>
  Effect.gen(function* () {
    const allTables = [...demo.setup.tables, ...demo.group.tables];
    const ingestor = yield* Ingestor;
    const store = yield* StateStore;
    const selectedTables =
      ingestor.resourceNames === undefined
        ? allTables
        : allTables.filter((table) => ingestor.resourceNames!.includes(table.name));

    const demoConnector: ConnectorDefinition = {
      name: demo.name,
      resources: selectedTables.map((table) => ({
        name: table.name,
        rowSchema: table.rowSchema,
        version: table.version,
        check: Effect.void,
        backfill: {
          pageCursor: Cursor.string(),
          cutoff: Cursor.isoDateTime(),
          fetch: () => Effect.succeed({ rows: [], hasMore: false }),
        },
      })),
    };

    const existing = yield* Effect.forEach(selectedTables, (table) =>
      store.getResourceState(table.name).pipe(Effect.map((state) => [table, state] as const)),
    );
    const alreadyCompleted = existing.every(([, state]) => state?.backfill?.completed === true);

    const now = options.now ?? (yield* DateTime.nowAsDate);
    const cutoff = now.toISOString();

    if (alreadyCompleted) {
      yield* Effect.forEach(
        existing,
        ([table, state]) =>
          store
            .clearResourceError(table.name, "backfill")
            .pipe(
              Effect.andThen(
                Metrics.setSyncState({ connector: demo.name, resource: table.name }, "live"),
              ),
              Effect.andThen(
                Metrics.setLastSuccessTimestamp(
                  { connector: demo.name, resource: table.name, source: "backfill" },
                  state?.backfill?.lastSuccessAt,
                ),
              ),
            ),
        { discard: true },
      );
    } else {
      yield* Effect.forEach(
        selectedTables,
        (table) =>
          store
            .setBackfillState(table.name, { cutoff, completed: false })
            .pipe(
              Effect.andThen(store.clearResourceError(table.name, "backfill")),
              Effect.andThen(
                Metrics.setSyncState({ connector: demo.name, resource: table.name }, "backfilling"),
              ),
            ),
        { discard: true },
      );
    }

    const healthPath: HttpRouter.PathInput = options.healthPath ?? "/health";
    const metricsPath = options.metricsPath === undefined ? "/metrics" : options.metricsPath;
    const statusPath = options.statusPath === undefined ? "/status" : options.statusPath;

    const routes = Layer.mergeAll(
      HttpRouter.add("GET", healthPath, Effect.succeed(HttpServerResponse.text("ok"))),
      ...(metricsPath === false
        ? []
        : [Observability.PrometheusMetrics.layerHttp({ path: metricsPath })]),
      ...(statusPath === false ? [] : [statusRoute(demoConnector, statusPath)]),
    );

    const serverLayer = HttpRouter.serve(routes, {
      disableLogger: options.disableHttpLogger ?? true,
    });

    return yield* Effect.gen(function* () {
      yield* Effect.logInfo("demo server ready").pipe(
        Effect.annotateLogs({
          [Telemetry.Attr.connectorName]: demo.name,
          resources: selectedTables.length,
          alreadyCompleted,
        }),
      );

      if (!alreadyCompleted) {
        yield* Effect.gen(function* () {
          yield* runDemo(demo, {
            bytes: options.bytes,
            seed: options.seed,
            batchSize: options.batchSize,
            now,
          });

          const lastSuccessAt = yield* DateTime.now.pipe(Effect.map(DateTime.formatIso));
          yield* Effect.forEach(
            selectedTables,
            (table) =>
              store
                .setBackfillState(table.name, { cutoff, completed: true, lastSuccessAt })
                .pipe(
                  Effect.andThen(store.clearResourceError(table.name, "backfill")),
                  Effect.andThen(
                    Metrics.setLastSuccessTimestamp(
                      { connector: demo.name, resource: table.name, source: "backfill" },
                      lastSuccessAt,
                    ),
                  ),
                  Effect.andThen(
                    Metrics.setSyncState({ connector: demo.name, resource: table.name }, "live"),
                  ),
                ),
            { discard: true },
          );
        }).pipe(
          Effect.catch((error) =>
            Effect.logError("Demo run failed", error).pipe(
              Effect.annotateLogs({ [Telemetry.Attr.connectorName]: demo.name }),
              Effect.andThen(
                Effect.forEach(
                  selectedTables,
                  (table) =>
                    Metrics.setSyncState(
                      { connector: demo.name, resource: table.name },
                      "error",
                    ).pipe(
                      Effect.andThen(
                        store
                          .setResourceError(table.name, "backfill", "ingest")
                          .pipe(
                            Effect.catch((stateError) =>
                              Effect.logWarning("Failed to persist demo error state", stateError),
                            ),
                          ),
                      ),
                    ),
                  { discard: true },
                ),
              ),
            ),
          ),
        );
      }

      return yield* Effect.never;
    }).pipe(Effect.provide(serverLayer));
  });

export const startDemo = (demo: DemoDefinition, options: StartDemoOptions) =>
  Effect.gen(function* () {
    yield* Effect.logInfo("starting demo server").pipe(Effect.annotateLogs({ port: options.port }));

    return yield* runDemoServer(demo, options).pipe(
      Effect.provide(NodeHttpServer.layer(createServer, { port: options.port })),
    );
  });

/**
 * Creates the command that writes demo data over Arrow Flight and keeps serving
 * health, status and metrics endpoints. Provide `StateStore` and
 * `RuntimeConfig.layerHosted()`.
 */
export const makeStartDemoCommand = (demo: DemoDefinition) =>
  Command.make("start-demo", startDemoFlags, ({ size, seed, batchSize }) =>
    Effect.gen(function* () {
      const port = yield* RuntimeConfig.httpPort;
      const now = yield* DateTime.nowAsDate;

      return yield* startDemo(demo, {
        port,
        bytes: size,
        seed: Option.getOrUndefined(seed),
        batchSize: Option.getOrUndefined(batchSize),
        now,
      }).pipe(
        Effect.provide(
          layerArrowFlightConfig({ resources: [...demo.setup.tables, ...demo.group.tables] }),
        ),
      );
    }).pipe(
      Effect.annotateLogs({ component: demo.name }),
      Effect.provide(Telemetry.layerOtlp()),
      Effect.provide(Logger.layer([Logger.consoleLogFmt])),
    ),
  ).pipe(
    Command.withDescription(
      "Write demo data for the bound tables and serve health, status and metrics",
    ),
  );
