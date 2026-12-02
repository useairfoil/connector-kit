import type { IcebergCatalog } from "@useairfoil/effect-iceberg";

import { Context, type Effect, type Scope } from "effect";

import type { Ingestor, IngestorError, IngestorOptions } from "../ingestor";
import type { CatalogManagerError } from "./error";
import type {
  Catalog,
  CreateCatalogRequest,
  TableStatus,
  UpdateCatalogRequest,
  UpdateTableRequest,
} from "./schema";

/** Effect service for managing catalog registrations and ingestion. */
export interface CatalogManagerService {
  /** Opens a scoped ingestor for an Iceberg table. */
  readonly ingestor: (
    options: IngestorOptions,
  ) => Effect.Effect<Ingestor, IngestorError, Scope.Scope>;

  /** Creates and validates a catalog registration. */
  readonly createCatalog: (
    request: CreateCatalogRequest,
  ) => Effect.Effect<void, CatalogManagerError>;

  /** Gets a catalog by its bare ID. */
  readonly getCatalog: (id: string) => Effect.Effect<Catalog, CatalogManagerError>;

  /** Updates mutable properties on an existing catalog registration. */
  readonly updateCatalog: (
    id: string,
    request: UpdateCatalogRequest,
  ) => Effect.Effect<void, CatalogManagerError>;

  /** Deletes a registration by its bare ID; upstream tables are kept. */
  readonly deleteCatalog: (id: string) => Effect.Effect<void, CatalogManagerError>;

  /** Gets persisted ingestion and maintenance status for a resolved table UUID. */
  readonly getTableStatus: (
    catalogId: string,
    tableUuid: string,
  ) => Effect.Effect<TableStatus, CatalogManagerError>;

  /** Updates a tracked table's Airfoil metadata binding without changing Iceberg. */
  readonly updateTable: (
    catalogId: string,
    tableUuid: string,
    request: UpdateTableRequest,
  ) => Effect.Effect<void, CatalogManagerError>;

  /**
   * Queues removal of a table's engine data and metadata by its resolved UUID.
   * The Iceberg table is kept; drop it through the catalog.
   */
  readonly deleteTable: (
    catalogId: string,
    tableUuid: string,
  ) => Effect.Effect<void, CatalogManagerError>;

  /**
   * Connects directly to the registered catalog. The caller needs network access.
   */
  readonly getIcebergCatalog: (
    id: string,
  ) => Effect.Effect<IcebergCatalog.Service, CatalogManagerError>;
}

/** Effect service tag for the catalog management API. */
export class CatalogManager extends Context.Service<CatalogManager, CatalogManagerService>()(
  "@useairfoil/api/CatalogManager",
) {}
