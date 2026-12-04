import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

const connectionFields = {
  apiBaseUrl: Manifest.string({
    runtimeKey: "TEMPLATE_API_BASE_URL",
    description: "Template API base URL.",
    default: "https://jsonplaceholder.typicode.com",
  }),
  apiToken: Manifest.optional(
    Manifest.secret({
      runtimeKey: "TEMPLATE_API_TOKEN",
      description: "Template API bearer token.",
    }),
  ),
};

const webhookFields = {
  webhookSecret: Manifest.secret({
    runtimeKey: "TEMPLATE_WEBHOOK_SECRET",
    description: "Signing secret of the template webhook.",
  }),
};

export const TemplateConnectionConfigDef = Manifest.defineConfig(connectionFields);
export const TemplateWebhookConfigDef = Manifest.defineConfig(webhookFields);
export const TemplateConfigDef = Manifest.defineConfig({
  ...connectionFields,
  ...webhookFields,
});

export type TemplateConnectionConfig = Manifest.ConfigValuesOf<typeof TemplateConnectionConfigDef>;
export type TemplateWebhookConfig = Manifest.ConfigValuesOf<typeof TemplateWebhookConfigDef>;
export type TemplateConfig = Manifest.ConfigValuesOf<typeof TemplateConfigDef>;

export const manifest = Manifest.define({
  name: "producer-template",
  title: "Producer Template",
  webhook: {
    path: "/webhooks/template",
    requirement: "required",
    events: [{ resource: "posts", types: ["post.created", "post.updated", "post.deleted"] }],
    configFields: ["webhookSecret"],
  },
  config: TemplateConfigDef.spec,
  resources: [
    {
      name: "posts",
      description: Iceberg.resolveDescription(tableSchemas.posts),
      capabilities: ["backfill", "changes", "webhook"],
    },
  ],
});
