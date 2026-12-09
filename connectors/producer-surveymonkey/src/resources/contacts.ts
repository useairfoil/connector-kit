import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { Context } from "./context";

import {
  ContactFieldFields,
  ContactFieldSchema,
  ContactFields,
  ContactListFields,
  ContactListMemberSchema,
  ContactListSchema,
  ContactSchema,
} from "../schemas/contacts";
import { listSnapshot, perParentSnapshot } from "./shared";

// Lists show one status at a time, `active` by default.
const statuses = ["active", "optout", "bounced"];

const ContactList = Schema.Struct(ContactListFields);
const ContactId = Schema.Struct({ id: Schema.String });

export const makeContacts = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "contacts",
    rowSchema: ContactSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(Effect.succeed(statuses), (status) =>
      client.list(Schema.Struct(ContactFields), "/contacts/bulk", { status }),
    )),
  });
});

export const makeContactLists = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "contact_lists",
    rowSchema: ContactListSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, ContactList, "/contact_lists")),
  });
});

export const makeContactListMembers = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "contact_list_members",
    rowSchema: ContactListMemberSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(client.list(ContactList, "/contact_lists"), (list) =>
      Effect.forEach(statuses, (status) =>
        client.list(ContactId, `/contact_lists/${list.id}/contacts`, { status }),
      ).pipe(
        Effect.map((contacts) =>
          contacts.flat().map((contact) => ({
            key: `${list.id}:${contact.id}`,
            contact_list_id: list.id,
            contact_id: contact.id,
          })),
        ),
      ),
    )),
  });
});

export const makeContactFields = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "contact_fields",
    rowSchema: ContactFieldSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(ContactFieldFields), "/contact_fields")),
  });
});
