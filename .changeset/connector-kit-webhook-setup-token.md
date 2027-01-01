---
"@useairfoil/connector-kit": patch
---

Let a webhook route suggest config values that the provider sends once, unsigned, when the customer makes the webhook, such as a signing secret. `start` reports them as a `webhook_config` notification, so the platform can show them to the customer and save them. The manifest webhook can also list setup `steps`.
