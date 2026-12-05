import type { Schema } from "effect";

import { CalendarSchema, ConferencingAppSchema } from "./schemas/apps";
import { OutOfOfficeSchema, ScheduleSchema } from "./schemas/availability";
import { BookingSchema } from "./schemas/bookings";
import { ContactSchema, ContactTagSchema } from "./schemas/contacts";
import { EventTypeHistorySchema, EventTypeSchema } from "./schemas/event-types";
import { EventRegistrationSchema, EventSchema } from "./schemas/events";
import { AttributeSchema, RoutingFormResponseSchema, RoutingFormSchema } from "./schemas/routing";
import { TeamMembershipSchema, TeamSchema, UserSchema } from "./schemas/teams";
import { BookingReferenceSchema, VideoRecordingSchema, VideoSessionSchema } from "./schemas/video";
import { WebhookSchema } from "./schemas/webhooks";
import { WorkflowSchema } from "./schemas/workflows";

export const tableSchemas: Readonly<Record<string, Schema.Top>> = {
  bookings: BookingSchema,
  event_types: EventTypeSchema,
  schedules: ScheduleSchema,
  out_of_office: OutOfOfficeSchema,
  users: UserSchema,
  teams: TeamSchema,
  team_memberships: TeamMembershipSchema,
  workflows: WorkflowSchema,
  contacts: ContactSchema,
  contact_tags: ContactTagSchema,
  calendars: CalendarSchema,
  conferencing_apps: ConferencingAppSchema,
  events: EventSchema,
  event_registrations: EventRegistrationSchema,
  attributes: AttributeSchema,
  routing_forms: RoutingFormSchema,
  routing_form_responses: RoutingFormResponseSchema,
  booking_references: BookingReferenceSchema,
  video_sessions: VideoSessionSchema,
  video_recordings: VideoRecordingSchema,
  event_type_history: EventTypeHistorySchema,
  webhooks: WebhookSchema,
};
