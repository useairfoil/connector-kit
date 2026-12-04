# Producer template

Keep this as small, provider-neutral reference code. It must run without
external credentials.

Keep these patterns:

- Config lives in `src/manifest.ts`.
- Every resource has a read-only config check.
- Every row schema ends with `Iceberg.identifier(...)`, and every resource
  declares a required, non-null version field.
- Runtime config uses Effect `Config`.
- The sandbox uses memory state and console ingestion.
- `start` uses hosted config, PostgreSQL state, and Arrow Flight ingestion.
- The API client retries with `HttpClient.retryTransient` and has a timeout.
  Add `withRateLimiter` when the provider documents a limit.
- `changes` re-reads recent updates on an interval. This API can't filter by
  time, so it reads the newest page. A real provider uses the cursor as its
  "updated since" filter.
- The webhook route has `verify` and a handler. `verify` runs when setup is
  confirmed, the handler runs for real events. Both call the same function.
- API tests use VCR.
- `src/tables.ts` lists the row schemas by resource name, for `create-table`.
- `src/demo/` has the demo. Its tables match the resources.
- Changes and webhooks send full rows. Tables with `_af_deleted` send `true` for
  deletes. If the provider can restore records, other rows send `false`.
- `main.ts` has the `setup`, `delete-tables`, `start`, `webhook`, `check`,
  `sandbox`, `create-table` and `demo` commands.
- The image runs as non-root and does not copy `.env` files.

When copying the template, replace the package name, manifest, config, API
client, schemas, resources, webhook verification, demo, and tests. Add a local
`AGENTS.md` with the provider auth, versioning, pagination, rate limits,
webhook rules, and schema risks.

The webhook verifier is an HMAC example. A real connector must use the
provider's scheme and fail when the signature or raw body is missing.
