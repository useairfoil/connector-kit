---
"@useairfoil/connector-kit": minor
"@useairfoil/producer-github": minor
"@useairfoil/producer-hubspot": minor
"@useairfoil/producer-incident-io": minor
"@useairfoil/producer-linear": minor
"@useairfoil/producer-polar": minor
"@useairfoil/producer-salesforce": minor
"@useairfoil/producer-shopify": minor
"@useairfoil/producer-stripe": minor
"@useairfoil/producer-zendesk": minor
---

Rename the `_deleted` delete marker column to `_af_deleted` because `_deleted` is a reserved Iceberg metadata column name. Existing tables with `_deleted` need to be dropped and created again.
