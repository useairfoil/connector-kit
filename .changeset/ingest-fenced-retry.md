---
"@useairfoil/api": patch
"@useairfoil/connector-kit": patch
---

Reopen the ingestion stream and retry when the engine stops accepting writes on it (`FAILED_PRECONDITION`), for example after a table is deleted and created again. `IngestorError` now has a `fenced` flag for this case.
