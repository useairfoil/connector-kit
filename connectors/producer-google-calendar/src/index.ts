declare const __COMMIT_SHA__: string | undefined;

export const commitSha = typeof __COMMIT_SHA__ === "undefined" ? undefined : __COMMIT_SHA__;

export * as GoogleCalendarClient from "./client/client";
export * as GoogleCalendarConnector from "./connector";
export { manifest } from "./manifest";
export type { AclRule } from "./schemas/acl";
export { AclRuleSchema } from "./schemas/acl";
export type { Calendar } from "./schemas/calendars";
export { CalendarSchema } from "./schemas/calendars";
export type { Color } from "./schemas/colors";
export { ColorSchema } from "./schemas/colors";
export type { Event, EventInstance } from "./schemas/events";
export { EventInstanceSchema, EventSchema } from "./schemas/events";
export type { Setting } from "./schemas/settings";
export { SettingSchema } from "./schemas/settings";
