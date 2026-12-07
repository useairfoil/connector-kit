declare const __COMMIT_SHA__: string | undefined;

export const commitSha = typeof __COMMIT_SHA__ === "undefined" ? undefined : __COMMIT_SHA__;

export * as DeelClient from "./client/client";
export * as DeelConnector from "./connector";
export { manifest } from "./manifest";
export { tableSchemas } from "./tables";
