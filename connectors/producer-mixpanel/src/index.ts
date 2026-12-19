declare const __COMMIT_SHA__: string | undefined;

export const commitSha = typeof __COMMIT_SHA__ === "undefined" ? undefined : __COMMIT_SHA__;

export * as MixpanelClient from "./client/client";
export * as MixpanelConnector from "./connector";
export { manifest } from "./manifest";
export { tableSchemas } from "./tables";
