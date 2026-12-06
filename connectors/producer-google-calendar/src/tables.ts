import type { Schema } from "effect";

import { AclRuleSchema } from "./schemas/acl";
import { CalendarSchema } from "./schemas/calendars";
import { ColorSchema } from "./schemas/colors";
import { EventInstanceSchema, EventSchema } from "./schemas/events";
import { SettingSchema } from "./schemas/settings";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  calendars: CalendarSchema,
  events: EventSchema,
  event_instances: EventInstanceSchema,
  acl_rules: AclRuleSchema,
  settings: SettingSchema,
  colors: ColorSchema,
};
