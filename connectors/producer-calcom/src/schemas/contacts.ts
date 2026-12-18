import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Optional, readAt } from "./shared";

const TagSchema = Schema.Struct({
  id: field(Schema.String, "Tag in `contact_tags`."),
  name: field(Schema.String, "Tag name."),
});

export const ContactFields = {
  id: field(Schema.String, "Contact ID."),
  type: field(Schema.String, "`calUser` if the email has a Cal.com account, else `nonCalUser`."),
  name: field(Optional(Schema.String), "Name, from the Cal.com account or as stored."),
  email: field(Schema.String, "Email."),
  isFavorite: field(Schema.Boolean, "Whether the contact is a favorite."),
  tags: field(Schema.Array(TagSchema), "Tags on the contact."),
  username: field(Optional(Schema.String), "Cal.com username, for `calUser` contacts."),
  bookingUrl: field(Optional(Schema.String), "Booking page, for `calUser` contacts."),
  groupBooking: field(
    Schema.optional(Schema.String),
    "Whether the contact can join a group booking: `eligible`, `outsideOrganization` or `unavailable`.",
  ),
};

export const ContactSchema = Schema.Struct({ ...ContactFields, readAt })
  .annotate({ description: "Contacts: the API key user's address book." })
  .pipe(Iceberg.identifier("id"));

export const ContactTagFields = {
  id: field(Schema.String, "Tag ID."),
  name: field(Schema.String, "Tag name."),
  contactCount: field(Schema.Int, "How many contacts have the tag."),
};

export const ContactTagSchema = Schema.Struct({ ...ContactTagFields, readAt })
  .annotate({ description: "Contact tags of the API key's user." })
  .pipe(Iceberg.identifier("id"));

export type Contact = Schema.Schema.Type<typeof ContactSchema>;
export type ContactTag = Schema.Schema.Type<typeof ContactTagSchema>;
