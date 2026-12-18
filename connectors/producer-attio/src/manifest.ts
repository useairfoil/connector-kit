import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const AttioConfigDef = Manifest.defineConfig({
  apiKey: Manifest.secret({
    runtimeKey: "ATTIO_API_KEY",
    description:
      "Attio workspace access token with read scopes, from Workspace settings > Developers.",
  }),
});

export type AttioConfig = Manifest.ConfigValuesOf<typeof AttioConfigDef>;

const resource = (name: string) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities: ["changes"] as const,
});

export const manifest = Manifest.define({
  name: "producer-attio",
  title: "Attio",
  config: AttioConfigDef.spec,
  resources: Object.keys(tableSchemas).map(resource),
});
