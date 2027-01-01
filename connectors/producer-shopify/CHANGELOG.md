# Change Log - @useairfoil/producer-shopify

<!-- This log was last generated on Thu, 29 Oct 2026 08:35:20 GMT and should not be manually modified. -->

<!-- Start content -->

## 0.6.1

### Patch Changes

- fee2ead: Remove personal data from the incident.io and Zendesk test recordings, add the missing auth and API version lines to the Polar, Shopify and Zendesk AGENTS.md files, and fix the Connector Kit README example.
- 890441c: Read provider enums as strings, so a new value no longer stops a table.
- 641ee4f: Use Effect's own `Retry-After` handling.
- a86273f: Retry the token request.
- Updated dependencies [841b389]
- Updated dependencies [f0cc593]
- Updated dependencies [587901c]
- Updated dependencies [fee2ead]
- Updated dependencies [65910ac]
- Updated dependencies [65910ac]
- Updated dependencies [841b389]
- Updated dependencies [271b601]
  - @useairfoil/connector-kit@0.15.1

## 0.6.0

### Minor Changes

- a8032ea: Add `start-demo` command and `AIRFOIL_DEMO_SIZE` / `AIRFOIL_DEMO_SEED` / `AIRFOIL_DEMO_BATCH_SIZE` environment variable fallbacks across Connector Kit and all producers.

### Patch Changes

- Updated dependencies [a8032ea]
  - @useairfoil/connector-kit@0.15.0

## 0.5.0

### Minor Changes

- 35b33c9: Rename the `_deleted` delete marker column to `_af_deleted` because `_deleted` is a reserved Iceberg metadata column name. Existing tables with `_deleted` need to be dropped and created again.

### Patch Changes

- Updated dependencies [35b33c9]
  - @useairfoil/connector-kit@0.14.0

## 0.4.6

### Patch Changes

- a5df9e3: Add a `delete-tables` command so the platform can reset removed resources. It deletes each table in `AIRFOIL_TABLE_BINDINGS` from the storage engine and the Iceberg catalog (data files are kept), and clears its connector state. Also add `CatalogManager.deleteTable` (`DELETE /catalogs/{id}/by-uuid/{table_uuid}`) and `StateStore.deleteResourceState`.
- Updated dependencies [a5df9e3]
- Updated dependencies [40b1fb1]
  - @useairfoil/connector-kit@0.13.0

## 0.4.5

### Patch Changes

- @useairfoil/connector-kit@0.12.1

## 0.4.4

### Patch Changes

- 6edd431: Add a `date` config field, a `multiline` option for secrets, and optional `label` and `placeholder` on config fields. Connectors use them for start dates, the Google Analytics private key, and example values.
- Updated dependencies [6edd431]
  - @useairfoil/connector-kit@0.12.0

## 0.4.3

### Patch Changes

- Updated dependencies [6f77858]
  - @useairfoil/connector-kit@0.11.1

## 0.4.2

### Patch Changes

- 21ebfbd: Expose resource descriptions in connector manifests using the same text as table comments.
  Add `Iceberg.resolveDescription(schema)` to read schema description annotations.
- Updated dependencies [21ebfbd]
  - @useairfoil/connector-kit@0.11.0

## 0.4.1

### Patch Changes

- f0a85af: Sync Shopify locations, inventory items, and stock levels by location, order transactions, fulfillments, and fulfillment orders.

  Sync discounts, inventory transfers, collections, abandoned checkouts, draft orders, and Shopify Payments balance transactions, payouts, and disputes.

  Include inventory shipments, returns, and reverse deliveries.

  Link variants to inventory and refresh refunds after settlement.

- Updated dependencies [f64079a]
  - @useairfoil/connector-kit@0.10.1

## 0.4.0

### Minor Changes

- 8bb1fc3: Normalize all connector webhook endpoints to `POST /webhook`. Update provider
  webhook URLs from `/webhooks/<provider>` to `/webhook` when upgrading; the old
  paths are no longer served.

### Patch Changes

- e3886f7: Log `batch ingested` with source, resource, row count, and cursor after every successful batch, regardless of the ingestor. Replace `Ingestor.layerConsole` with a silent `Ingestor.layerNoop` for sandbox runs.
- bcab8e9: Stop dumping metrics to stdout in sandbox mode. Keep normal logs, the metrics endpoint, and OTLP export.

  Use single-line logfmt output in sandbox and hosted runs so log attributes stay on the same line as the message.

- Updated dependencies [e3886f7]
- Updated dependencies [65daf45]
  - @useairfoil/connector-kit@0.10.0

## 0.3.1

### Patch Changes

- Updated dependencies [921dd17]
  - @useairfoil/connector-kit@0.9.0

## 0.3.0

### Minor Changes

- 95a25a4: Export `commitSha` from every connector with `GIT_COMMIT` embedded at build time,
  or `undefined` when it is not set.

## 0.2.3

### Patch Changes

- fbbee5b: Add connector setup metadata, connection checks, and verification-only webhook commands.
- Updated dependencies [fbbee5b]
  - @useairfoil/connector-kit@0.8.0

## 0.2.2

### Patch Changes

- d5fb3b5: Let the catalog assign field IDs instead of storing IDs in row schemas.
- 3cb46f1: Add setup to create or verify configured tables before start and demo.
- d5fb3b5: refactor: rename wings-related packages
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [0d4a9da]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [4e94276]
  - @useairfoil/connector-kit@0.7.0

## 0.2.1

Thu, 29 Oct 2026 08:35:20 GMT

### Patches

- name table keys and read customers again on webhooks (jadejajaipal5@gmail.com)
- add linked demo data for Shopify (jadejajaipal5@gmail.com)
- connectors: create Iceberg tables on startup and via CLI (jadejajaipal5@gmail.com)
- extend the Shopify producer with customers, orders, and refunds (jadejajaipal5@gmail.com)
- update the test ingestor for batch results and update Effect dependencies to 4.0.7 (jadejajaipal5@gmail.com)
- update to Effect v4 stable (jadejajaipal5@gmail.com)
- use the iceberg native connector ingestion runtime (jadejajaipal5@gmail.com)
- simplify retries and pagination, pin the API version, and update webhook and delete handling (jadejajaipal5@gmail.com)
- refresh rejected access tokens and use valid default table names (jadejajaipal5@gmail.com)

## 0.2.0

Mon, 24 Aug 2026 18:56:59 GMT

### Minor changes

- producer-shopify: adopt shared hosted runtime bindings (jadejajaipal5@gmail.com)

## 0.1.1

Thu, 13 Aug 2026 17:12:03 GMT

### Patches

- producer-shopify: add client credentials and harden product sync (jadejajaipal5@gmail.com)
- producers: report API retry metrics (jadejajaipal5@gmail.com)
- producers: add manifest and sub path (jadejajaipal5@gmail.com)
- chore: support Effect v4 RC (jadejajaipal5@gmail.com)
- producer-shopify: handle API throttling and retries (jadejajaipal5@gmail.com)
- feat: add connector configuration check and dockerfile (jadejajaipal5@gmail.com)
- producers: adopt hosted config and PostgreSQL state (jadejajaipal5@gmail.com)
