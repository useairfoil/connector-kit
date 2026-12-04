declare const __COMMIT_SHA__: string | undefined;

export const commitSha = typeof __COMMIT_SHA__ === "undefined" ? undefined : __COMMIT_SHA__;

export * as IcsClient from "./client/client";
export * as IcsConnector from "./connector";
export { manifest } from "./manifest";
export type { Calendar } from "./schemas/calendars";
export { CalendarSchema } from "./schemas/calendars";
export type { Event } from "./schemas/events";
export { EventSchema } from "./schemas/events";
