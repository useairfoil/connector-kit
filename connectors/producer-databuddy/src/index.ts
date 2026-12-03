declare const __COMMIT_SHA__: string | undefined;

export const commitSha = typeof __COMMIT_SHA__ === "undefined" ? undefined : __COMMIT_SHA__;

export * as DatabuddyClient from "./client/client";
export * as DatabuddyConnector from "./connector";
export { manifest } from "./manifest";
export type { CustomEvent } from "./schemas/custom-events";
export { CustomEventSchema } from "./schemas/custom-events";
export type { Engagement } from "./schemas/engagement";
export { EngagementSchema } from "./schemas/engagement";
export type { ErrorRow } from "./schemas/errors";
export { ErrorSchema } from "./schemas/errors";
export type { Event } from "./schemas/events";
export { EventSchema } from "./schemas/events";
export type { OutgoingLink } from "./schemas/outgoing-links";
export { OutgoingLinkSchema } from "./schemas/outgoing-links";
export type { WebVital } from "./schemas/web-vitals";
export { WebVitalSchema } from "./schemas/web-vitals";
export type { Website } from "./schemas/websites";
export { WebsiteSchema } from "./schemas/websites";
