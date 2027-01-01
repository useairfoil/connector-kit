# Notion producer

- Auth: API token of an internal connection, with Read content, Read comments
  and user information with emails. Agents need "View sessions and interact
  with agents" and a Business plan.
- Webhooks: optional. Events carry IDs only, so each one reads its page or
  list again. Signed with the verification token Notion sends once, unsigned,
  at setup (`X-Notion-Signature`, `sha256=` HMAC-SHA256 of the raw body). The
  route reports that token through `suggestConfig`.
- API version: `2026-12-01` (`apiVersion` in `src/client/client.ts`).

## Rules

- On `2026-12-01`, search and data source queries return only the title
  property. Queries send `filter_properties` with every column ID; changes
  read data source pages again by ID, which returns every property.
- Edit times are rounded to the minute, so every table's version is `readAt`.
- `archive_status: "all"` covers Notion's archived pages, not the trash.
  Trashed pages only show in search with `filter.in_trash: true` (checked
  live).
- Adding a block moves the page's `last_edited_time`; adding a comment does
  not (checked live). That is why comments read every page once a day.
- A data source query stops at 10,000 rows (`request_status: incomplete`).
  Start again from the last time read.
- Keep one `Fetch.changes` per table. The agents endpoints fail on plans
  below Business, and that must stop only those tables.

## VCR

Record against a test workspace with `NOTION_PLAN=standard`, so the recording
stays under Notion's limit. The test splits tables into groups so a replay
stays under the `business` limit and doesn't wait. Replace the member's name,
email, avatar and the workspace name and ID after recording.
