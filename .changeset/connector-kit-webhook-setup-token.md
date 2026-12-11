---
"@useairfoil/connector-kit": patch
---

Let a webhook route read a setup token that the provider sends once, unsigned, when the customer makes the webhook. The `webhook` command reports it as a `webhook_token` notification, so the platform can show it to the customer and store it as the signing secret.
