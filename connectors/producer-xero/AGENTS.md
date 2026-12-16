# Xero producer

- Auth: client credentials from the customer's "Just my organisation" app.
  The token is for that one organisation, so requests send no
  `xero-tenant-id`. Xero documents this for custom connections. It isn't
  checked live for single-org apps yet, since that needs a paid plan.
- Scopes: fixed in `src/client/auth.ts`, plus payroll when `XERO_PAYROLL` is
  on. Xero refuses the whole token for a scope the app lacks, so only add a
  scope every app can have, or put it behind a setting.
- Webhooks: optional, `XERO_WEBHOOK_KEY`. Verify `x-xero-signature` against
  the raw body. Events only name records, so each one is read again.
- APIs: Accounting 2.0, Payroll AU 1.0, Payroll UK and NZ 2.0, Assets,
  Projects and Files. Each has its own paging, date format and casing. Check
  the spec for each new list.

## Rules

- Accounting and Payroll AU dates are `/Date(ms+0000)/` (`DotNetDate`). The
  rest are ISO, some without a zone, which is UTC (`IsoDate`).
- One `RateLimiter` at 55 calls a minute and a semaphore of 5 sit in the
  client. They wait, they don't fail. Don't add sleeps.
- A 401 with `insufficient_scope` or a 403 means the plan, region or scope
  doesn't allow the table. It fails that table only.
- Snapshot tables send every row with one `readAt` when the list changes.
- Live data differs from the spec in places. AU `DaysInPayrollYear` is a
  string, NZ payslip `specialTaxRate` a number, UK earnings orders come under
  `statutoryDeductions`, and some payroll lists answer 200 with a `null` list.
  Decode what Xero sends.
- The payroll schemas were generated from the official OpenAPI specs
  (XeroAPI/Xero-OpenAPI). When fixing a field, fix it in the schema file and
  check it against a real response.

## VCR

Recorded through a free "Web app" with a code-flow token, since free apps
can't use client credentials. The tests give the client that token and the
tenant header. `api.vcr.test.ts` is the Demo Company (Global). Each
`payroll-*.vcr.test.ts` is the Demo Company reset to that country in My Xero.
Payroll there starts only after Payroll is opened once in the web app.

Requests use a fixed clock, so `If-Modified-Since` matches the cassette.
Recording retries 429s under VCR, so a 429 is never saved. After recording,
replace the login user's name, email and user IDs, and the organisation ID,
with dummy values. The client credentials token call itself is not recorded.
