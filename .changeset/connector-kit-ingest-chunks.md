---
"@useairfoil/connector-kit": patch
---

Send large ingest batches to Arrow Flight in parts of 500 rows. Wings rejects messages over 4 MiB, and one big batch could go over it.
