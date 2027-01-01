import type { RecordBatch, TypeMap } from "apache-arrow";
import type { TableIdentifier } from "iceberg-js";

import { CatalogManager, type Ingestor as EngineIngestor } from "@useairfoil/api";
import {
  Array as Arr,
  Config,
  Effect,
  Layer,
  Number as Num,
  Schedule,
  ScopedRef,
  Semaphore,
} from "effect";
import { FetchHttpClient } from "effect/http";

import type { TableSource } from "../core/types";

import { ConnectorError } from "../errors";
import { compileTable } from "../iceberg/table";
import * as RuntimeConfig from "../runtime-config";
import { makeRowEncoder, type RowEncoder } from "./arrow";
import { Ingestor, type IngestorService } from "./service";

/** One catalog and an Iceberg table for each resource that runs. */
export type ArrowFlightIngestorConfig<Source extends TableSource = TableSource> = {
  readonly connector: Source;
  readonly catalog: string;
  readonly tables: RuntimeConfig.ResolvedTableBindings<Source>;
};

type IngestorEntry = {
  readonly encode: RowEncoder;
  readonly push: (batch: RecordBatch<TypeMap>) => Effect.Effect<void, ConnectorError>;
};

type PreparedTable = {
  readonly resource: string;
  readonly identifier: TableIdentifier;
  readonly encode: RowEncoder;
};

// The engine rejects messages over 4 MB. This leaves room for the message headers.
const maxBatchBytes = 3 * 1024 * 1024;

const encodeBatches = (
  encode: RowEncoder,
  rows: ReadonlyArray<object>,
): Effect.Effect<ReadonlyArray<RecordBatch<TypeMap>>, ConnectorError> =>
  encode(rows).pipe(
    Effect.flatMap((encoded) => {
      if (encoded.data.byteLength <= maxBatchBytes || rows.length === 1) {
        return Effect.succeed([encoded]);
      }
      return Effect.forEach(Arr.splitAt(rows, Math.ceil(rows.length / 2)), (half) =>
        encodeBatches(encode, half),
      ).pipe(Effect.map(Arr.flatten));
    }),
  );

const connectorError = (message: string, cause?: unknown) => new ConnectorError({ message, cause });

/** Compiles local schemas and opens one Arrow Flight stream per bound resource. */
export const layerArrowFlight = <const Source extends TableSource>(
  config: ArrowFlightIngestorConfig<Source>,
): Layer.Layer<Ingestor, ConnectorError, CatalogManager.CatalogManager> =>
  Layer.effect(Ingestor)(
    Effect.gen(function* () {
      const manager = yield* CatalogManager.CatalogManager;
      const bindings: Partial<Record<string, RuntimeConfig.TableBinding>> = config.tables;

      const prepared: Array<PreparedTable> = [];
      for (const resource of config.connector.resources) {
        const binding = bindings[resource.name];
        if (!binding) continue;

        const { namespace, name } = binding;
        const identifier = { namespace, name };
        const { schema } = yield* compileTable(resource.rowSchema).pipe(
          Effect.mapError((cause) =>
            connectorError(`Invalid schema for ${resource.name}: ${cause.message}`, cause),
          ),
        );

        const encode = yield* makeRowEncoder(schema, resource.version);
        prepared.push({ resource: resource.name, identifier, encode });
      }

      const entries = new Map<string, IngestorEntry>();
      for (const { resource, identifier, encode } of prepared) {
        const open = manager.ingestor({
          catalog: config.catalog,
          namespace: identifier.namespace,
          table: identifier.name,
        });
        const current = yield* ScopedRef.fromAcquire(open).pipe(
          Effect.mapError((cause) =>
            connectorError(`Failed to open ingestor for ${resource}`, cause),
          ),
        );
        const reopening = yield* Semaphore.make(1);

        // A closed stream fails every push, so only the first push to see it opens a new one.
        const reopen = (closed: EngineIngestor.Ingestor) =>
          reopening.withPermit(
            ScopedRef.get(current).pipe(
              Effect.flatMap((ingestor) =>
                ingestor === closed ? ScopedRef.set(current, open) : Effect.void,
              ),
            ),
          );

        entries.set(resource, {
          encode,
          push: (batch) =>
            ScopedRef.get(current).pipe(
              Effect.flatMap((ingestor) =>
                ingestor
                  .push(batch)
                  .pipe(
                    Effect.tapError((error) => (error.closed ? reopen(ingestor) : Effect.void)),
                  ),
              ),
              Effect.retry({
                while: (error) => error.closed ?? false,
                times: 3,
                schedule: Schedule.spaced("1 second"),
              }),
              Effect.mapError((cause) =>
                connectorError(`Failed to ingest rows for ${resource}`, cause),
              ),
            ),
        });
      }

      const service: IngestorService = {
        resourceNames: prepared.map(({ resource }) => resource),
        ingest: ({ resource, batch }) => {
          const entry = entries.get(resource);

          if (!entry) return Effect.fail(connectorError(`Unknown resource ${resource}`));
          if (batch.rows.length === 0) return Effect.succeed({ rows: 0, bytes: 0 });

          return encodeBatches(entry.encode, batch.rows).pipe(
            Effect.tap((batches) => Effect.forEach(batches, entry.push, { discard: true })),
            Effect.map((batches) => ({
              rows: batch.rows.length,
              bytes: Num.sumAll(batches.map((encoded) => encoded.data.byteLength)),
            })),
          );
        },
      };

      return Ingestor.of(service);
    }),
  );

/** Configures Arrow Flight ingestion from the hosted URL, catalog and table bindings. */
export const layerArrowFlightConfig = (connector: TableSource) =>
  Layer.unwrap(
    Effect.gen(function* () {
      const { catalog, uri, flightUri } = yield* Config.all({
        catalog: RuntimeConfig.catalog,
        uri: RuntimeConfig.engineUri,
        flightUri: RuntimeConfig.flightUri,
      }).pipe(
        Effect.mapError((cause) => connectorError("Invalid Arrow Flight configuration", cause)),
      );

      if (uri.protocol !== "http:" && uri.protocol !== "https:") {
        return yield* Effect.fail(connectorError("Invalid Arrow Flight URL"));
      }
      if (flightUri.protocol !== "http:" && flightUri.protocol !== "https:") {
        return yield* Effect.fail(connectorError("Invalid Arrow Flight URL"));
      }

      const tables = yield* RuntimeConfig.loadTableBindings(connector).pipe(
        Effect.mapError((cause) => connectorError(cause.message, cause)),
      );
      const manager = CatalogManager.layer({ engineUri: uri.href, flightUri: flightUri.href }).pipe(
        Layer.provide(FetchHttpClient.layer),
      );

      return layerArrowFlight({ connector, catalog, tables }).pipe(Layer.provide(manager));
    }),
  );
