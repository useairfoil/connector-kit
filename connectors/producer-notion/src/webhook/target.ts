import { Schema } from "effect";

/** What a webhook asks a resource to read again: a page, data source, database or view. */
export const WebhookTargetSchema = Schema.Struct({ id: Schema.String });
