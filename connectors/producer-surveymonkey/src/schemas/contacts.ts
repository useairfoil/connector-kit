import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Optional, readAt, StringMap } from "./shared";

export const ContactFields = {
  id: field(Schema.String, "Contact ID."),
  first_name: field(Optional(Schema.String), "First name."),
  last_name: field(Optional(Schema.String), "Last name."),
  email: field(Optional(Schema.String), "Email."),
  phone_number: field(Optional(Schema.String), "Phone number."),
  status: field(Schema.String, "Status: `active`, `optout` or `bounced`."),
  custom_fields: field(
    Optional(StringMap),
    "Custom field values by field number. Labels are in `contact_fields`.",
  ),
};

export const ContactSchema = Schema.Struct({ ...ContactFields, readAt })
  .annotate({ description: "Contacts in the address book." })
  .pipe(Iceberg.identifier("id"));

export const ContactListFields = {
  id: field(Schema.String, "Contact list ID."),
  name: field(Schema.String, "Name."),
};

export const ContactListSchema = Schema.Struct({ ...ContactListFields, readAt })
  .annotate({ description: "Contact lists." })
  .pipe(Iceberg.identifier("id"));

export const ContactListMemberSchema = Schema.Struct({
  key: field(Schema.String, "Contact list ID and contact ID."),
  contact_list_id: field(Schema.String, "List in `contact_lists`."),
  contact_id: field(Schema.String, "Contact in `contacts`."),
  readAt,
})
  .annotate({ description: "Which contacts are in which contact list." })
  .pipe(Iceberg.identifier("key"));

export const ContactFieldFields = {
  id: field(Schema.String, "Field number, from 1."),
  label: field(Schema.String, "Label."),
};

export const ContactFieldSchema = Schema.Struct({ ...ContactFieldFields, readAt })
  .annotate({ description: "Labels of the contact custom fields." })
  .pipe(Iceberg.identifier("id"));
