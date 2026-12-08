import type { Demo } from "@useairfoil/connector-kit";

import {
  activityId,
  attributeId,
  attributes,
  choiceId,
  choices,
  clock,
  domain,
  listId,
  memberActor,
  memberEmail,
  memberId,
  members,
  objectId,
  objects,
  parentIdOf,
  type ParentKind,
  type SetupRows,
  uuid,
} from "./shared";

const config = JSON.stringify({
  currency: { default_currency_code: null, display_type: null },
  record_reference: { allowed_object_ids: null },
});

const kindOf = (parent: string): ParentKind =>
  parent === "key_accounts" ? "lists" : parent === "phone_calls" ? "activities" : "objects";

// [kind, parent slug, title]
const views = [
  ["objects", "companies", "All companies"],
  ["objects", "companies", "Enterprise accounts"],
  ["objects", "deals", "Pipeline"],
  ["objects", "people", "Champions"],
  ["lists", "key_accounts", "At risk accounts"],
] as const;

export const setupRows = (context: Demo.DemoContext): SetupRows => {
  const { now } = context;
  const { hoursAgo } = clock(context);
  const readAt = now;
  const createdAt = hoursAgo(24 * 400);

  const choiceRows = choices.flatMap(([parent, slug, titles]) =>
    titles.map((title) => ({
      id: choiceId(parent, slug, title),
      attribute_id: attributeId(parent, slug),
      target: kindOf(parent),
      parent_id: parentIdOf(kindOf(parent), parent),
      title,
      is_archived: false,
      readAt,
    })),
  );
  const isStatus = ({ attribute_id }: { readonly attribute_id: string }) =>
    attributes.some(
      ([, parent, slug, , type]) => type === "status" && attributeId(parent, slug) === attribute_id,
    );

  return {
    workspace_members: members.map(([first_name, last_name, access_level], member) => ({
      id: memberId(member),
      first_name,
      last_name,
      avatar_url: null,
      email_address: memberEmail(member),
      access_level,
      created_at: hoursAgo(24 * (400 - member * 30)),
      readAt,
    })),
    objects: objects.map(([api_slug, singular_noun, plural_noun]) => ({
      id: objectId(api_slug),
      api_slug,
      singular_noun,
      plural_noun,
      created_at: api_slug === "projects" ? hoursAgo(24 * 120) : createdAt,
      readAt,
    })),
    lists: [
      {
        id: listId,
        api_slug: "key_accounts",
        name: "Key accounts",
        parent_object: ["companies"],
        workspace_access: "full-access",
        workspace_member_access: [],
        created_by_actor: memberActor(0),
        created_at: hoursAgo(24 * 90),
        readAt,
      },
    ],
    attributes: attributes.map(([target, parent, api_slug, title, type, is_multiselect]) => ({
      id: attributeId(parent, api_slug),
      target,
      parent_id: parentIdOf(target, parent),
      title,
      description: null,
      api_slug,
      type,
      is_system_attribute: target !== "lists" && parent !== "projects",
      is_writable: true,
      is_required: false,
      is_unique: api_slug === "domains" || api_slug === "email_addresses",
      is_multiselect,
      is_default_value_enabled: false,
      is_archived: false,
      default_value: null,
      relationship: null,
      config,
      created_at: createdAt,
      readAt,
    })),
    select_options: choiceRows.filter((row) => !isStatus(row)),
    statuses: choiceRows.filter(isStatus).map((row) => ({
      ...row,
      celebration_enabled: row.title === "Won 🎉",
      target_time_in_status: row.title === "Onboarding" ? "P30D" : null,
    })),
    views: views.map(([target, parent, title], index) => ({
      id: uuid(0x9, 0, index),
      target,
      parent_id: parentIdOf(target, parent),
      title,
      created_at: hoursAgo(24 * (60 - index)),
      readAt,
    })),
    activities: [
      {
        id: activityId,
        api_slug: "phone_calls",
        singular_noun: "Phone call",
        plural_noun: "Phone calls",
        extends: [{ schema_id: uuid(0xa), schema_slug: "calls" }],
        is_system_activity: true,
        created_at: createdAt,
        readAt,
      },
    ],
    webhooks: [
      {
        id: uuid(0xb),
        target_url: `https://hooks.${domain}/attio`,
        status: "active",
        subscriptions: [
          { event_type: "record.created", filter: null },
          {
            event_type: "list-entry.updated",
            filter: JSON.stringify({
              $and: [{ field: "id.list_id", operator: "equals", value: listId }],
            }),
          },
        ],
        created_at: hoursAgo(24 * 30),
        readAt,
      },
    ],
  };
};
