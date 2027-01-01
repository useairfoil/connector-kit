# Change Log - @useairfoil/connector-kit

<!-- This log was last generated on Thu, 29 Oct 2026 08:35:20 GMT and should not be manually modified. -->

<!-- Start content -->

## 0.15.1

### Patch Changes

- 841b389: Start changes from the saved backfill cutoff when no changes cursor is saved, so a restart loses no rows.
- f0cc593: Answer `HEAD` and `GET` on webhook paths with `200`, so providers that check a webhook URL before saving it, such as Intercom, accept it.
- 587901c: Let a webhook route suggest config values that the provider sends once, unsigned, when the customer makes the webhook, such as a signing secret. `start` reports them as a `webhook_config` notification, so the platform can show them to the customer and save them. The manifest webhook can also list setup `steps`.
- fee2ead: Remove personal data from the incident.io and Zendesk test recordings, add the missing auth and API version lines to the Polar, Shopify and Zendesk AGENTS.md files, and fix the Connector Kit README example.
- 65910ac: Split batches that are too big for one Arrow Flight message.
- 65910ac: Open a new ingestion stream when the current one ends, such as after an engine restart.
- 841b389: Try a failed source again every 5 minutes instead of stopping it until a restart.
- 271b601: Set up the other tables when one fails, and report every failure at the end.
- Updated dependencies [65910ac]
  - @useairfoil/api@0.7.1

## 0.15.0

### Minor Changes

- a8032ea: Add `start-demo` command and `AIRFOIL_DEMO_SIZE` / `AIRFOIL_DEMO_SEED` / `AIRFOIL_DEMO_BATCH_SIZE` environment variable fallbacks across Connector Kit and all producers.

## 0.14.0

### Minor Changes

- 35b33c9: Rename the `_deleted` delete marker column to `_af_deleted` because `_deleted` is a reserved Iceberg metadata column name. Existing tables with `_deleted` need to be dropped and created again.

## 0.13.0

### Minor Changes

- a5df9e3: Add a `delete-tables` command so the platform can reset removed resources. It deletes each table in `AIRFOIL_TABLE_BINDINGS` from the storage engine and the Iceberg catalog (data files are kept), and clears its connector state. Also add `CatalogManager.deleteTable` (`DELETE /catalogs/{id}/by-uuid/{table_uuid}`) and `StateStore.deleteResourceState`.

### Patch Changes

- 40b1fb1: Reopen the ingestion stream and retry when the engine stops accepting writes on it (`FAILED_PRECONDITION`), for example after a table is deleted and created again. `IngestorError` now has a `fenced` flag for this case.
- Updated dependencies [a5df9e3]
- Updated dependencies [40b1fb1]
- Updated dependencies [2d7d18b]
  - @useairfoil/api@0.7.0

## 0.12.1

### Patch Changes

- Updated dependencies [4da3202]
  - @useairfoil/api@0.6.0

## 0.12.0

### Minor Changes

- 6edd431: Add a `date` config field, a `multiline` option for secrets, and optional `label` and `placeholder` on config fields. Connectors use them for start dates, the Google Analytics private key, and example values.

## 0.11.1

### Patch Changes

- 6f77858: Create missing parent layers of nested namespaces in order during table setup.

## 0.11.0

### Minor Changes

- 21ebfbd: Expose resource descriptions in connector manifests using the same text as table comments.
  Add `Iceberg.resolveDescription(schema)` to read schema description annotations.

## 0.10.1

### Patch Changes

- f64079a: Allow up to four minutes for a hosted credential check, so it can wait out provider rate limits.

## 0.10.0

### Minor Changes

- e3886f7: Log `batch ingested` with source, resource, row count, and cursor after every successful batch, regardless of the ingestor. Replace `Ingestor.layerConsole` with a silent `Ingestor.layerNoop` for sandbox runs.
- 65daf45: Add per-route webhook status to the status endpoint, including the path,
  acknowledgement mode, latest HTTP outcome, timestamped safe error summary, and last request
  time. Observations reset on restart and are null before the first request. A
  successful request clears the previous error. With after-enqueue acknowledgement,
  success means the request was accepted and queued, not that ingestion finished.

## 0.9.0

### Minor Changes

- 921dd17: Read the `check` and `webhook` notifier URL from `AIRFOIL_NOTIFIER_URL` when
  `--notifier` is not passed.

## 0.8.0

### Minor Changes

- fbbee5b: Add connector setup metadata, connection checks, and verification-only webhook commands.

## 0.7.0

### Minor Changes

- d5fb3b5: Rename layerWings, layerWingsConfig, and WingsIngestorConfig to layerArrowFlight, layerArrowFlightConfig, and ArrowFlightIngestorConfig.
- d5fb3b5: Create tables through the REST catalog and use catalog-assigned field IDs. Remove explicit field ID annotations and replace makeCreateTableCommitRequest with makeCreateTableRequest.
- d5fb3b5: Rename WINGS_URI to ENGINE_URI and runtime configuration wingsUri to engineUri. Rename the engine-backed table helper and its URI option accordingly. Update hosted configuration to use ENGINE_URI; the old key is no longer read.

### Patch Changes

- d5fb3b5: Use the renamed @useairfoil/api client package.
- d5fb3b5: Update apache-arrow to 21.2.0.
- 0d4a9da: Create connector tables with setup and bounded catalog retries. Configure checkpoint intervals during setup and pipeline demo writes.
- d5fb3b5: readme: cleanup package readmes
- d5fb3b5: Make demo ingestion batch sizes configurable through the CLI and run options.
- d5fb3b5: Allow setting table creation properties and add a demo checkpoint interval flag.
- d5fb3b5: Make the demo seed optional and generate random data when it is omitted.
- d5fb3b5: Parse demo sizes with human-format and show human-readable sizes in demo logs.
- d5fb3b5: Support FLIGHT_URI for ingestion, defaulting to ENGINE_URI when unset.
- d5fb3b5: Read OTEL_EXPORTER_OTLP_HEADERS with Config.Record and URL-decode header values.
- d5fb3b5: Prepare missing namespaces and validate unencrypted, unpartitioned v3 tables for ingestion and repeated create-table commands.
- 4e94276: Disable flaky test
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
- Updated dependencies [d5fb3b5]
  - @useairfoil/api@0.5.0

## 0.6.1

Thu, 29 Oct 2026 08:35:20 GMT

### Patches

- update to Effect v4 stable (jadejajaipal5@gmail.com)
- add one-off connector demo mode and update Effect dependencies to 4.0.7 (jadejajaipal5@gmail.com)
- run only the resources that have a table binding (jadejajaipal5@gmail.com)
- connector-kit: use explicit field IDs in Iceberg schemas (jadejajaipal5@gmail.com)
- add Metrics.retrySchedule, rename the delete column to \_deleted, and rerun changes while more pages remain (jadejajaipal5@gmail.com)
- replace publishers with iceberg native ingestor (jadejajaipal5@gmail.com)
- name row keys with `Iceberg.identifier` and send full rows (jadejajaipal5@gmail.com)
- add shared change feeds and include source errors in logs (jadejajaipal5@gmail.com)

## 0.6.0

Mon, 24 Aug 2026 18:56:59 GMT

### Minor changes

- connector-kit: add operator-ready hosted bindings and OTel metrics (jadejajaipal5@gmail.com)

## 0.5.3

Thu, 13 Aug 2026 17:12:03 GMT

### Patches

- connector-kit: add numeric manifest constraints (jadejajaipal5@gmail.com)
- connector-kit: add hosted config and durable state (jadejajaipal5@gmail.com)
- feat: add connector configuration checks (jadejajaipal5@gmail.com)
- connector-kit: manifest, add metrics and status endpoints (jadejajaipal5@gmail.com)
- chore: support Effect v4 RC (jadejajaipal5@gmail.com)
- connector-kit: add expiring provider token cache (jadejajaipal5@gmail.com)
- connector-kit: add runtime health and observability (jadejajaipal5@gmail.com)

## 0.5.0

Fri, 19 Jun 2026 12:39:54 GMT

### Minor changes

- feat: improve webhook handling, add telemetry support and update runConnector (jadejajaipal5@gmail.com)

### Patches

- ack: refactor (jadejajaipal5@gmail.com)
- connector-kit: add Telemetry.layer and Telemetry.layerConfig (jadejajaipal5@gmail.com)
- connector-kit: publish to Wings tables (jadejajaipal5@gmail.com)
- connector-kit: surface error in telemetry & fix sandbox entrypoints (jadejajaipal5@gmail.com)
- feat(connector-kit): add OTel span instrumentation (jadejajaipal5@gmail.com)
- connector-kit: add connector app runtime APIs (jadejajaipal5@gmail.com)
- connector-kit: add resource mutation runtime (jadejajaipal5@gmail.com)
