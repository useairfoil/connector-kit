import { CatalogManager } from "@useairfoil/api";
import { Effect, Option, type Schema } from "effect";
import { Command } from "effect/cli";

import { retryCatalogRequest } from "../catalog/retry";
import { ConnectorError } from "../errors";
import * as RuntimeConfig from "../runtime-config";
import { StateStore } from "../state-store";
import { catalogRetryFlags } from "./setup";

type CatalogError = { readonly status?: number };

const isNotFound = (error: CatalogError) => error.status === 404;

const tableName = (binding: RuntimeConfig.TableBinding) =>
  [...binding.namespace, binding.name].join(".");

/** Deletes the bound tables and their connector state. Data files are kept, and reruns skip what's already gone. */
export const makeDeleteTablesCommand = (schemas: Readonly<Record<string, Schema.Top>>) =>
  Command.make("delete-tables", catalogRetryFlags, ({ retryInterval, retries }) =>
    Effect.gen(function* () {
      const source = { resources: Object.keys(schemas).map((name) => ({ name })) };
      const tables = yield* RuntimeConfig.loadTableBindings(source);
      const uri = yield* RuntimeConfig.engineUri;
      const catalogId = yield* RuntimeConfig.catalog;
      const manager = yield* CatalogManager.make({ engineUri: uri.href });
      const state = yield* StateStore;

      const request = <A, E extends CatalogError, R>(effect: Effect.Effect<A, E, R>) =>
        retryCatalogRequest(effect, { interval: retryInterval, times: retries });

      const catalog = yield* request(manager.getIcebergCatalog(catalogId));

      const deleteTable = Effect.fnUntraced(
        function* (resource: string, binding: RuntimeConfig.TableBinding) {
          const table = yield* request(catalog.loadTable(binding)).pipe(
            Effect.map(Option.some),
            Effect.catchIf(isNotFound, () => Effect.succeedNone),
          );

          // The engine goes first: the UUID comes from the catalog, so after the drop a rerun can't find it.
          if (Option.isSome(table)) {
            yield* request(manager.deleteTable(catalogId, table.value["table-uuid"])).pipe(
              Effect.catchIf(isNotFound, () => Effect.void),
            );
            yield* request(catalog.dropTable(binding, { purge: false })).pipe(
              Effect.catchIf(isNotFound, () => Effect.void),
            );
          }

          yield* state.deleteResourceState(resource);
          yield* Effect.logInfo(`Deleted ${tableName(binding)}`);
        },
        (effect, _resource, binding) =>
          Effect.mapError(
            effect,
            (cause) =>
              new ConnectorError({ message: `Failed to delete ${tableName(binding)}`, cause }),
          ),
      );

      yield* Effect.forEach(
        source.resources,
        ({ name }) => {
          const binding = tables[name];
          return binding ? deleteTable(name, binding) : Effect.void;
        },
        { discard: true },
      );
    }),
  ).pipe(
    Command.withDescription(
      "Delete the tables in AIRFOIL_TABLE_BINDINGS and their connector state",
    ),
  );
