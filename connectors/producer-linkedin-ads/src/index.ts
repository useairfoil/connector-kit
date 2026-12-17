declare const __COMMIT_SHA__: string | undefined;

export const commitSha = typeof __COMMIT_SHA__ === "undefined" ? undefined : __COMMIT_SHA__;

export * as LinkedInAdsClient from "./client/client";
export * as LinkedInAdsConnector from "./connector";
export { manifest } from "./manifest";
