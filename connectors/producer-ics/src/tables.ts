import type { Schema } from "effect";

import { CalendarSchema } from "./schemas/calendars";
import { EventSchema } from "./schemas/events";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  calendars: CalendarSchema,
  events: EventSchema,
};
