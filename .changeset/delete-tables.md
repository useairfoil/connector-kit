---
"@useairfoil/api": minor
"@useairfoil/connector-kit": minor
"@useairfoil/producer-facebook-ads": patch
"@useairfoil/producer-github": patch
"@useairfoil/producer-google-analytics": patch
"@useairfoil/producer-hubspot": patch
"@useairfoil/producer-incident-io": patch
"@useairfoil/producer-linear": patch
"@useairfoil/producer-polar": patch
"@useairfoil/producer-salesforce": patch
"@useairfoil/producer-shopify": patch
"@useairfoil/producer-stripe": patch
"@useairfoil/producer-zendesk": patch
---

Add a `delete-tables` command so the platform can reset removed resources. It deletes each table in `AIRFOIL_TABLE_BINDINGS` from the storage engine and the Iceberg catalog (data files are kept), and clears its connector state. Also add `CatalogManager.deleteTable` (`DELETE /catalogs/{id}/by-uuid/{table_uuid}`) and `StateStore.deleteResourceState`.
