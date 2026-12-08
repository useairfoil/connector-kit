import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { AttioClientService } from "../client/client";

import {
  ActivityRecordFields,
  ActivityRecordSchema,
  CompanySchema,
  CustomObjectRecordSchema,
  DealSchema,
  ListEntryFields,
  ListEntrySchema,
  PersonSchema,
  RecordFields,
  UserSchema,
  WorkspaceSchema,
} from "../schemas/records";
import { activities, lists, objects } from "./setup";
import { often, readEach, readFirst, snapshot } from "./shared";

// Query lists take any page size. 500 is their default.
const query = (max?: number) => ({ paging: { kind: "query", size: 500 } as const, max });

const RecordApiSchema = Schema.Struct({
  id: Schema.Struct({ object_id: Schema.String, record_id: Schema.String }),
  ...RecordFields,
});
const ListEntryApiSchema = Schema.Struct({
  id: Schema.Struct({ list_id: Schema.String, entry_id: Schema.String }),
  ...ListEntryFields,
});
const ActivityRecordApiSchema = Schema.Struct({
  id: Schema.Struct({ activity_id: Schema.String, record_id: Schema.String }),
  ...ActivityRecordFields,
});

/** Records of an object, by slug or ID. */
export const records = (client: AttioClientService, object: string, max?: number) =>
  client
    .list(RecordApiSchema, `/objects/${object}/records/query`, query(max))
    .pipe(
      Effect.map((rows) =>
        rows.map(({ id, ...row }) => ({ id: id.record_id, object_id: id.object_id, ...row })),
      ),
    );

export const listEntries = (client: AttioClientService, listId: string, max?: number) =>
  client
    .list(ListEntryApiSchema, `/lists/${listId}/entries/query`, query(max))
    .pipe(
      Effect.map((rows) =>
        rows.map(({ id, ...row }) => ({ id: id.entry_id, list_id: id.list_id, ...row })),
      ),
    );

const activityRecords = (client: AttioClientService, activityId: string, max?: number) =>
  client
    .list(ActivityRecordApiSchema, `/activities/${activityId}/records/query`, query(max))
    .pipe(
      Effect.map((rows) =>
        rows.map(({ id, ...row }) => ({ id: id.record_id, activity_id: id.activity_id, ...row })),
      ),
    );

const standard = {
  people: PersonSchema,
  companies: CompanySchema,
  deals: DealSchema,
  users: UserSchema,
  workspaces: WorkspaceSchema,
} as const;

const isStandard = (slug: string | null) => slug !== null && Object.hasOwn(standard, slug);

export const makeStandardRecords = (client: AttioClientService) =>
  Effect.forEach(Object.entries(standard), ([name, rowSchema]) =>
    snapshot(records(client, name), often, records(client, name, 1)).pipe(
      Effect.map((source) => Resource.entity({ name, rowSchema, version: "readAt", ...source })),
    ),
  );

export const makeCustomObjectRecords = Effect.fnUntraced(function* (client: AttioClientService) {
  const custom = objects(client).pipe(
    Effect.map((all) => all.filter(({ api_slug }) => !isStandard(api_slug))),
  );
  return Resource.entity({
    name: "custom_object_records",
    rowSchema: CustomObjectRecordSchema,
    version: "readAt",
    ...(yield* snapshot(
      readEach(custom, ({ id, api_slug }) =>
        records(client, id).pipe(
          Effect.map((rows) => rows.map((row) => ({ ...row, object: api_slug }))),
        ),
      ),
      often,
      readFirst(custom, ({ id }) => records(client, id, 1)),
    )),
  });
});

export const makeListEntries = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "list_entries",
    rowSchema: ListEntrySchema,
    version: "readAt",
    ...(yield* snapshot(
      readEach(lists(client), ({ id }) => listEntries(client, id)),
      often,
      readFirst(lists(client), ({ id }) => listEntries(client, id, 1)),
    )),
  });
});

export const makeActivityRecords = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "activity_records",
    rowSchema: ActivityRecordSchema,
    version: "readAt",
    ...(yield* snapshot(
      readEach(activities(client), ({ id }) => activityRecords(client, id)),
      often,
      readFirst(activities(client), ({ id }) => activityRecords(client, id, 1)),
    )),
  });
});
