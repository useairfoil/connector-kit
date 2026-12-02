import type { IcebergCatalog } from "@useairfoil/effect-iceberg";
import type { Effect } from "effect";

import { CatalogManagerError } from "./error";
import { CatalogManager, type CatalogManagerService } from "./service";

export type { CatalogManagerOptions } from "./config";
export { CatalogManagerError } from "./error";
export { layer, layerConfig, make } from "./layer";
export * from "./schema";
export { CatalogManager, type CatalogManagerService } from "./service";

type CatalogManagerFnParams<T extends keyof CatalogManagerService> = Parameters<
  CatalogManagerService[T]
>;

/** Opens a scoped ingestor for a Iceberg table. */
export const ingestor = (...args: CatalogManagerFnParams<"ingestor">) =>
  CatalogManager.use((service) => service.ingestor(...args));

/** Creates and validates a catalog. */
export const createCatalog = (...args: CatalogManagerFnParams<"createCatalog">) =>
  CatalogManager.use((service) => service.createCatalog(...args));

/** Gets a catalog by its bare ID. */
export const getCatalog = (...args: CatalogManagerFnParams<"getCatalog">) =>
  CatalogManager.use((service) => service.getCatalog(...args));

/** Updates mutable properties on an existing catalog. */
export const updateCatalog = (...args: CatalogManagerFnParams<"updateCatalog">) =>
  CatalogManager.use((service) => service.updateCatalog(...args));

/** Deletes a catalog by its bare ID. */
export const deleteCatalog = (...args: CatalogManagerFnParams<"deleteCatalog">) =>
  CatalogManager.use((service) => service.deleteCatalog(...args));

/** Gets persisted ingestion and maintenance status for a resolved table UUID. */
export const getTableStatus = (...args: CatalogManagerFnParams<"getTableStatus">) =>
  CatalogManager.use((service) => service.getTableStatus(...args));

/** Updates a tracked table's Airfoil metadata binding without changing Iceberg. */
export const updateTable = (...args: CatalogManagerFnParams<"updateTable">) =>
  CatalogManager.use((service) => service.updateTable(...args));

/** Queues removal of a table's engine data and metadata; the Iceberg table is kept. */
export const deleteTable = (...args: CatalogManagerFnParams<"deleteTable">) =>
  CatalogManager.use((service) => service.deleteTable(...args));

/** Connects directly to the registered upstream catalog; the caller needs network access. */
export const getIcebergCatalog = (
  ...args: CatalogManagerFnParams<"getIcebergCatalog">
): Effect.Effect<IcebergCatalog.Service, CatalogManagerError, CatalogManager> =>
  CatalogManager.use((service) => service.getIcebergCatalog(...args));
