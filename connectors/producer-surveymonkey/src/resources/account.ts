import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { Context } from "./context";

import {
  GroupFields,
  GroupMemberFields,
  GroupMemberSchema,
  GroupSchema,
  RoleFields,
  RoleSchema,
  UserFields,
  UserSchema,
  WebhookFields,
  WebhookSchema,
  WorkgroupFields,
  WorkgroupMemberFields,
  WorkgroupMemberSchema,
  WorkgroupSchema,
  WorkgroupShareFields,
  WorkgroupShareSchema,
} from "../schemas/account";
import { FolderFields, FolderSchema } from "../schemas/surveys";
import { listSnapshot, perParentSnapshot, snapshot } from "./shared";

const IdSchema = Schema.Struct({ id: Schema.String });

export const makeUsers = Effect.fnUntraced(function* ({ client }: Context) {
  const read = client
    .get(Schema.Struct(UserFields), "/users/me")
    .pipe(Effect.map((user) => [user]));
  return Resource.entity({
    name: "users",
    rowSchema: UserSchema,
    version: "readAt",
    ...(yield* snapshot(read, read)),
  });
});

const groupIds = ({ client }: Context) => client.list(IdSchema, "/groups");

export const makeGroups = Effect.fnUntraced(function* (context: Context) {
  return Resource.entity({
    name: "groups",
    rowSchema: GroupSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(groupIds(context), ({ id }) =>
      context.client
        .get(Schema.Struct(GroupFields), `/groups/${id}`)
        .pipe(Effect.map((group) => [group])),
    )),
  });
});

export const makeGroupMembers = Effect.fnUntraced(function* (context: Context) {
  return Resource.entity({
    name: "group_members",
    rowSchema: GroupMemberSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(groupIds(context), ({ id }) =>
      context.client
        .list(Schema.Struct(GroupMemberFields), `/groups/${id}/members`, {
          include: "first_name,last_name,user_id,email,type,language,status",
        })
        .pipe(
          Effect.map((members) =>
            members.map((member) => ({
              key: `${id}:${member.id}`,
              group_id: id,
              ...member,
            })),
          ),
        ),
    )),
  });
});

const workgroupIds = ({ client }: Context) => client.list(IdSchema, "/workgroups");

export const makeWorkgroups = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "workgroups",
    rowSchema: WorkgroupSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(WorkgroupFields), "/workgroups")),
  });
});

export const makeWorkgroupMembers = Effect.fnUntraced(function* (context: Context) {
  return Resource.entity({
    name: "workgroup_members",
    rowSchema: WorkgroupMemberSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(workgroupIds(context), ({ id }) =>
      context.client.list(Schema.Struct(WorkgroupMemberFields), `/workgroups/${id}/members`).pipe(
        Effect.map((members) =>
          members.map((member) => ({
            key: `${id}:${member.id}`,
            workgroup_id: id,
            ...member,
          })),
        ),
      ),
    )),
  });
});

export const makeWorkgroupShares = Effect.fnUntraced(function* (context: Context) {
  return Resource.entity({
    name: "workgroup_shares",
    rowSchema: WorkgroupShareSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(workgroupIds(context), ({ id }) =>
      context.client.list(Schema.Struct(WorkgroupShareFields), `/workgroups/${id}/shares`),
    )),
  });
});

export const makeRoles = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "roles",
    rowSchema: RoleSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(RoleFields), "/roles")),
  });
});

/** Callback URLs keep only scheme, host and path, since a query can hold a secret. */
const trimUrl = (url: string | null | undefined) => {
  if (!url) return url;
  const parsed = URL.parse(url);
  return parsed === null ? null : `${parsed.origin}${parsed.pathname}`;
};

export const makeWebhooks = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "webhooks",
    rowSchema: WebhookSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      // Unlike other lists, it rejects `per_page` over 100.
      client.list(IdSchema, "/webhooks", { per_page: 100 }),
      ({ id }) =>
        client.get(Schema.Struct(WebhookFields), `/webhooks/${id}`).pipe(
          Effect.map((webhook) => [
            {
              ...webhook,
              subscription_url: trimUrl(webhook.subscription_url),
            },
          ]),
        ),
    )),
  });
});

export const makeFolders = Effect.fnUntraced(function* ({ client }: Context) {
  return Resource.entity({
    name: "survey_folders",
    rowSchema: FolderSchema,
    version: "readAt",
    ...(yield* listSnapshot(client, Schema.Struct(FolderFields), "/survey_folders")),
  });
});
