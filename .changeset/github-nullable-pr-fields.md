---
"@useairfoil/producer-github": patch
---

Accept pull requests whose fork owner was deleted, where GitHub sends `head.label` as null, and pull request files where GitHub sends `sha` as null. Before, these stopped the `pull_requests` and `pull_request_files` syncs. `head.label` and `base.label` are now optional in the `pull_requests` table, so an existing table needs to be dropped and created again.
