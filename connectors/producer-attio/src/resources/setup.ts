import { type ConnectorError, Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { AttioClientService } from "../client/client";

import {
  ActivityFields,
  ActivitySchema,
  AttributeFields,
  AttributeSchema,
  ListFields,
  ListSchema,
  ObjectFields,
  ObjectSchema,
  SelectOptionFields,
  SelectOptionSchema,
  StatusFields,
  StatusSchema,
  ViewFields,
  ViewSchema,
  WebhookFields,
  WebhookSchema,
  WorkspaceMemberFields,
  WorkspaceMemberSchema,
} from "../schemas/setup";
import { hourly, readEach, snapshot } from "./shared";

const ObjectApiSchema = Schema.Struct({
  id: Schema.Struct({ object_id: Schema.String }),
  ...ObjectFields,
});
const ListApiSchema = Schema.Struct({
  id: Schema.Struct({ list_id: Schema.String }),
  ...ListFields,
});
const ActivityApiSchema = Schema.Struct({
  id: Schema.Struct({ activity_id: Schema.String }),
  ...ActivityFields,
});
const AttributeApiSchema = Schema.Struct({
  id: Schema.Struct({ attribute_id: Schema.String }),
  ...AttributeFields,
});
const SelectOptionApiSchema = Schema.Struct({
  id: Schema.Struct({ option_id: Schema.String }),
  ...SelectOptionFields,
});
const StatusApiSchema = Schema.Struct({
  id: Schema.Struct({ status_id: Schema.String }),
  ...StatusFields,
});
const ViewApiSchema = Schema.Struct({
  id: Schema.Struct({ view_id: Schema.String }),
  ...ViewFields,
});
const WebhookApiSchema = Schema.Struct({
  id: Schema.Struct({ webhook_id: Schema.String }),
  ...WebhookFields,
});
const WorkspaceMemberApiSchema = Schema.Struct({
  id: Schema.Struct({ workspace_member_id: Schema.String }),
  ...WorkspaceMemberFields,
});

export const objects = (client: AttioClientService) =>
  client
    .list(ObjectApiSchema, "/objects")
    .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.object_id, ...row }))));

export const lists = (client: AttioClientService) =>
  client
    .list(ListApiSchema, "/lists")
    .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.list_id, ...row }))));

export const activities = (client: AttioClientService) =>
  client
    .list(ActivityApiSchema, "/activities", { paging: { kind: "cursor", size: 1000 } })
    .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.activity_id, ...row }))));

type Parent = { readonly target: "objects" | "lists" | "activities"; readonly parent_id: string };

const parentsOf = (
  client: AttioClientService,
  targets: ReadonlyArray<Parent["target"]>,
): Effect.Effect<ReadonlyArray<Parent>, ConnectorError> => {
  const reads: Record<
    Parent["target"],
    Effect.Effect<ReadonlyArray<{ readonly id: string }>, ConnectorError>
  > = { objects: objects(client), lists: lists(client), activities: activities(client) };
  return readEach(Effect.succeed(targets), (target) =>
    reads[target].pipe(Effect.map((rows) => rows.map(({ id }) => ({ target, parent_id: id })))),
  );
};

const perParentRows = <P extends object, Row>(
  parents: Effect.Effect<ReadonlyArray<P>, ConnectorError>,
  read: (parent: P) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) =>
  readEach(parents, (parent) =>
    read(parent).pipe(Effect.map((rows) => rows.map((row) => ({ ...parent, ...row })))),
  );

const attributes = (client: AttioClientService) =>
  perParentRows(parentsOf(client, ["objects", "lists", "activities"]), (parent) =>
    client
      .list(AttributeApiSchema, `/${parent.target}/${parent.parent_id}/attributes`, {
        params: { show_archived: true },
        paging: { kind: "offset", size: 500 },
      })
      .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.attribute_id, ...row })))),
  );

const attributesOfType = (client: AttioClientService, type: "select" | "status") =>
  attributes(client).pipe(
    Effect.map((all) =>
      all
        .filter((attribute) => attribute.type === type)
        .map(({ id, target, parent_id }) => ({ attribute_id: id, target, parent_id })),
    ),
  );

const choicesPath = (
  { target, parent_id, attribute_id }: Parent & { readonly attribute_id: string },
  kind: "options" | "statuses",
) => `/${target}/${parent_id}/attributes/${attribute_id}/${kind}`;

export const makeWorkspaceMembers = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "workspace_members",
    rowSchema: WorkspaceMemberSchema,
    version: "readAt",
    ...(yield* snapshot(
      client
        .list(WorkspaceMemberApiSchema, "/workspace_members")
        .pipe(
          Effect.map((rows) =>
            rows.map(({ id, ...row }) => ({ id: id.workspace_member_id, ...row })),
          ),
        ),
      hourly,
    )),
  });
});

export const makeObjects = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "objects",
    rowSchema: ObjectSchema,
    version: "readAt",
    ...(yield* snapshot(objects(client), hourly)),
  });
});

export const makeLists = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "lists",
    rowSchema: ListSchema,
    version: "readAt",
    ...(yield* snapshot(lists(client), hourly)),
  });
});

export const makeActivities = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "activities",
    rowSchema: ActivitySchema,
    version: "readAt",
    ...(yield* snapshot(activities(client), hourly)),
  });
});

export const makeAttributes = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "attributes",
    rowSchema: AttributeSchema,
    version: "readAt",
    ...(yield* snapshot(attributes(client), hourly)),
  });
});

export const makeSelectOptions = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "select_options",
    rowSchema: SelectOptionSchema,
    version: "readAt",
    ...(yield* snapshot(
      perParentRows(attributesOfType(client, "select"), (attribute) =>
        client
          .list(SelectOptionApiSchema, choicesPath(attribute, "options"), {
            params: { show_archived: true },
          })
          .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.option_id, ...row })))),
      ),
      hourly,
    )),
  });
});

export const makeStatuses = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "statuses",
    rowSchema: StatusSchema,
    version: "readAt",
    ...(yield* snapshot(
      perParentRows(attributesOfType(client, "status"), (attribute) =>
        client
          .list(StatusApiSchema, choicesPath(attribute, "statuses"), {
            params: { show_archived: true },
          })
          .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.status_id, ...row })))),
      ),
      hourly,
    )),
  });
});

export const makeViews = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "views",
    rowSchema: ViewSchema,
    version: "readAt",
    ...(yield* snapshot(
      perParentRows(parentsOf(client, ["objects", "lists"]), (parent) =>
        client
          .list(ViewApiSchema, `/${parent.target}/${parent.parent_id}/views`, {
            params: { show_archived: true },
            paging: { kind: "cursor", size: 1000 },
          })
          .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.view_id, ...row })))),
      ),
      hourly,
    )),
  });
});

export const makeWebhooks = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "webhooks",
    rowSchema: WebhookSchema,
    version: "readAt",
    ...(yield* snapshot(
      client
        .list(WebhookApiSchema, "/webhooks", { paging: { kind: "offset", size: 100 } })
        .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.webhook_id, ...row })))),
      hourly,
    )),
  });
});
