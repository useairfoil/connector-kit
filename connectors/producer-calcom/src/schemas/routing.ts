import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

export const AttributeFields = {
  id: field(Schema.String, "Attribute ID."),
  teamId: field(Long, "Organization of the attribute."),
  type: field(
    Schema.String,
    "Type: `TEXT`, `NUMBER`, `DATE`, `SINGLE_SELECT`, `MULTI_SELECT` or `USER_RELATIONSHIP`.",
  ),
  name: field(Schema.String, "Attribute name."),
  slug: field(Schema.String, "Attribute slug."),
  enabled: field(Schema.Boolean, "Whether it shows on member profiles."),
  usersCanEditRelation: field(
    Schema.optional(Schema.Boolean),
    "Whether members can edit the relation.",
  ),
};

export const AttributeOptionSchema = Schema.Struct({
  id: field(Schema.String, "Option ID."),
  value: field(Schema.String, "Option value."),
  slug: field(Schema.String, "Option slug."),
});

export const AttributeSchema = Schema.Struct({
  ...AttributeFields,
  options: field(Schema.Array(AttributeOptionSchema), "Options of select attributes."),
  readAt,
})
  .annotate({
    description: "Organization member attributes, used to route bookings.",
  })
  .pipe(Iceberg.identifier("id"));

export const RoutingFormFields = {
  id: field(Schema.String, "Routing form ID."),
  name: field(Schema.String, "Form name."),
  description: field(Optional(Schema.String), "Form description."),
  position: field(Schema.Int, "Sort position."),
  userId: field(Long, "User who created the form."),
  teamId: field(Optional(Long), "Team that owns the form."),
  disabled: field(Schema.Boolean, "Whether the form is turned off."),
  fields: field(Schema.optionalKey(Json), "Questions on the form, as JSON."),
  routes: field(Schema.optionalKey(Json), "Rules that pick the event type or host, as JSON."),
  settings: field(Schema.optionalKey(Json), "Settings, as JSON."),
  createdAt: field(Timestamp, "Time the form was created."),
  updatedAt: field(Timestamp, "Time the form last changed."),
};

export const RoutingFormSchema = Schema.Struct({ ...RoutingFormFields, readAt })
  .annotate({
    description: "Routing forms: questions that send guests to the right host.",
  })
  .pipe(Iceberg.identifier("id"));

export const RoutingFormResponseFields = {
  id: field(Long, "Response ID."),
  formId: field(Schema.String, "Routing form in `routing_forms`."),
  formFillerId: field(Schema.String, "ID of who filled in the form."),
  routedToBookingUid: field(Optional(Schema.String), "Booking in `bookings` it led to, if any."),
  response: field(Json, "Answers, by field, as JSON."),
  createdAt: field(Timestamp, "Time the form was sent."),
};

export const RoutingFormResponseSchema = Schema.Struct({
  ...RoutingFormResponseFields,
  readAt: field(
    Schema.Date,
    "Time the connector read the response. The API filters by update time but doesn't return it.",
  ),
})
  .annotate({
    description: "Routing form responses: answers and the booking they led to.",
  })
  .pipe(Iceberg.identifier("id"));

export type Attribute = Schema.Schema.Type<typeof AttributeSchema>;
export type RoutingForm = Schema.Schema.Type<typeof RoutingFormSchema>;
export type RoutingFormResponse = Schema.Schema.Type<typeof RoutingFormResponseSchema>;
