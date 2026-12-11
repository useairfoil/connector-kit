import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { PartFields } from "./conversations";
import { field, Id, Json, Optional, RefIds, StringMap, Time } from "./shared";

const TicketFields = {
  id: field(Schema.String, "Ticket ID. The same as its conversation ID."),
  ticket_id: field(Optional(Schema.String), "Ticket number shown to people."),
  category: field(Optional(Schema.String), "`Customer`, `Back-office` or `Tracker`."),
  channel: field(Optional(Schema.String), "Channel it came in on."),
  ticket_attributes: field(
    Optional(StringMap),
    "Ticket attributes by name. Values that aren't text are JSON. Types are in `ticket_type_attributes`.",
  ),
  ticket_state: field(
    Optional(
      Schema.Struct({
        id: Id,
        category: Optional(Schema.String),
        internal_label: Optional(Schema.String),
        external_label: Optional(Schema.String),
      }),
    ),
    "State, from `ticket_states`.",
  ),
  ticket_type: field(
    Optional(Schema.Struct({ id: Id, name: Optional(Schema.String) })),
    "Type, from `ticket_types`.",
  ),
  contact_ids: field(Optional(RefIds("contacts")), "Contacts in `contacts` on it."),
  admin_assignee_id: field(Optional(Id), "Admin in `admins` it is assigned to."),
  team_assignee_id: field(Optional(Id), "Team in `teams` it is assigned to."),
  company_id: field(Optional(Schema.String), "Company in `companies`."),
  created_at: field(Time, "Created."),
  updated_at: field(Time, "Last changed."),
  open: field(Optional(Schema.Boolean), "Whether it is open."),
  snoozed_until: field(Optional(Time), "Snoozed until."),
  is_shared: field(Optional(Schema.Boolean), "Whether contacts can see it."),
  previous_ticket_state_id: field(Optional(Schema.String), "State before the last change."),
  linked_objects: field(Optional(Json), "Linked tickets and conversations, as JSON."),
};

export const TicketApi = Schema.Struct(TicketFields).pipe(
  Schema.encodeKeys({ contact_ids: "contacts" }),
);

export const TicketSchema = Schema.Struct(TicketFields)
  .annotate({ description: "Tickets: customer, back-office and tracker." })
  .pipe(Iceberg.identifier("id"));

const TicketPartFields = {
  ...PartFields,
  previous_ticket_state: field(Optional(Schema.String), "State before it."),
  ticket_state: field(Optional(Schema.String), "State after it."),
  updated_attribute_data: field(
    Optional(Json),
    "Attribute it changed, and the new value, as JSON.",
  ),
};

export const TicketPartApi = Schema.Struct(TicketPartFields);

export const TicketPartSchema = Schema.Struct({
  ...TicketPartFields,
  ticket_id: field(Schema.String, "Ticket in `tickets`."),
})
  .annotate({ description: "Replies, notes and state changes on tickets." })
  .pipe(Iceberg.identifier("id"));
