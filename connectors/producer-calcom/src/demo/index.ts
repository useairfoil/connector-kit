import { ConnectorApp, Demo, RuntimeConfig } from "@useairfoil/connector-kit";
import { Command } from "effect/cli";

import { CalendarSchema, ConferencingAppSchema } from "../schemas/apps";
import { OutOfOfficeSchema, ScheduleSchema } from "../schemas/availability";
import { BookingSchema } from "../schemas/bookings";
import { ContactSchema, ContactTagSchema } from "../schemas/contacts";
import { EventTypeHistorySchema, EventTypeSchema } from "../schemas/event-types";
import { EventRegistrationSchema, EventSchema } from "../schemas/events";
import { AttributeSchema, RoutingFormResponseSchema, RoutingFormSchema } from "../schemas/routing";
import { TeamMembershipSchema, TeamSchema, UserSchema } from "../schemas/teams";
import { BookingReferenceSchema, VideoRecordingSchema, VideoSessionSchema } from "../schemas/video";
import { WebhookSchema } from "../schemas/webhooks";
import { WorkflowSchema } from "../schemas/workflows";
import { bookingRows } from "./bookings";
import { setupRows } from "./setup";

export const demo = Demo.define({
  name: "producer-calcom",
  setup: {
    tables: [
      Demo.table({ name: "users", rowSchema: UserSchema, version: "readAt" }),
      Demo.table({ name: "teams", rowSchema: TeamSchema, version: "readAt" }),
      Demo.table({
        name: "team_memberships",
        rowSchema: TeamMembershipSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "schedules",
        rowSchema: ScheduleSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "out_of_office",
        rowSchema: OutOfOfficeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "event_types",
        rowSchema: EventTypeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "workflows",
        rowSchema: WorkflowSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "contacts",
        rowSchema: ContactSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "contact_tags",
        rowSchema: ContactTagSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "calendars",
        rowSchema: CalendarSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "conferencing_apps",
        rowSchema: ConferencingAppSchema,
        version: "readAt",
      }),
      Demo.table({ name: "events", rowSchema: EventSchema, version: "readAt" }),
      Demo.table({
        name: "attributes",
        rowSchema: AttributeSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "routing_forms",
        rowSchema: RoutingFormSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "event_type_history",
        rowSchema: EventTypeHistorySchema,
        version: "readAt",
      }),
      Demo.table({ name: "webhooks", rowSchema: WebhookSchema, version: "readAt" }),
    ],
    rows: setupRows,
  },
  group: {
    tables: [
      Demo.table({
        name: "bookings",
        rowSchema: BookingSchema,
        version: "version",
      }),
      Demo.table({
        name: "routing_form_responses",
        rowSchema: RoutingFormResponseSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "event_registrations",
        rowSchema: EventRegistrationSchema,
        version: "readAt",
      }),
      Demo.table({
        name: "booking_references",
        rowSchema: BookingReferenceSchema,
        version: "readAt",
      }),
      Demo.table({ name: "video_sessions", rowSchema: VideoSessionSchema, version: "readAt" }),
      Demo.table({ name: "video_recordings", rowSchema: VideoRecordingSchema, version: "readAt" }),
    ],
    rows: bookingRows,
  },
});

export const demoCommand = ConnectorApp.makeDemoCommand(demo).pipe(
  Command.provide(RuntimeConfig.layerHosted()),
);
