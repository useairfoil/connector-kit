import type { Schema } from "effect";

import { CustomEventSchema } from "./schemas/custom-events";
import { EngagementSchema } from "./schemas/engagement";
import { ErrorSchema } from "./schemas/errors";
import { EventSchema } from "./schemas/events";
import { OutgoingLinkSchema } from "./schemas/outgoing-links";
import { WebVitalSchema } from "./schemas/web-vitals";
import { WebsiteSchema } from "./schemas/websites";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  websites: WebsiteSchema,
  events: EventSchema,
  custom_events: CustomEventSchema,
  engagement: EngagementSchema,
  errors: ErrorSchema,
  web_vitals: WebVitalSchema,
  outgoing_links: OutgoingLinkSchema,
};
