import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  ContractCustomFieldSchema,
  CustomFieldFields,
  DepartmentFields,
  DepartmentSchema,
  GroupFields,
  GroupSchema,
  LegalEntityFields,
  LegalEntitySchema,
  ManagerFields,
  ManagerSchema,
  OrganizationFields,
  OrganizationSchema,
  OrganizationStructureFields,
  OrganizationStructureSchema,
  OrganizationTaskFields,
  OrganizationTaskSchema,
  PeopleCustomFieldSchema,
  RoleFields,
  RoleSchema,
  TeamFields,
  TeamSchema,
  WorkerRelationTypeFields,
  WorkerRelationTypeSchema,
  WorkingLocationFields,
  WorkingLocationSchema,
} from "../schemas/organization";
import { type ResourceContext, snapshot } from "./shared";

const LegalEntityApiSchema = Schema.Struct(LegalEntityFields);
const CustomFieldApiSchema = Schema.Struct(CustomFieldFields);

/** Legal entities, for this table and the tables read per legal entity. */
export const legalEntities = ({ client }: ResourceContext) =>
  client.list(LegalEntityApiSchema, "/legal-entities", {
    params: { include_archived: true },
    paging: { kind: "cursor", size: 100 },
  });

export const makeOrganizations = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "organizations",
    rowSchema: OrganizationSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(OrganizationFields), "/organizations"))),
  });
});

export const makeLegalEntities = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "legal_entities",
    rowSchema: LegalEntitySchema,
    version: "readAt",
    ...(yield* snapshot(legalEntities(context))),
  });
});

export const makeTeams = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "teams",
    rowSchema: TeamSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(TeamFields), "/teams"))),
  });
});

export const makeDepartments = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "departments",
    rowSchema: DepartmentSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(DepartmentFields), "/departments"))),
  });
});

export const makeGroups = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "groups",
    rowSchema: GroupSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(GroupFields), "/groups", {
        params: { include_archived_groups: true },
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeManagers = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "managers",
    rowSchema: ManagerSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(ManagerFields), "/managers", {
        paging: { kind: "offset", size: 100 },
      }),
    )),
  });
});

export const makeOrganizationStructures = Effect.fnUntraced(function* ({
  client,
}: ResourceContext) {
  return Resource.entity({
    name: "organization_structures",
    rowSchema: OrganizationStructureSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(OrganizationStructureFields), "/hris/organization_structures", {
        paging: { kind: "offset", size: 200 },
      }),
    )),
  });
});

export const makeContractCustomFields = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "contract_custom_fields",
    rowSchema: ContractCustomFieldSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(CustomFieldApiSchema, "/contracts/custom_fields"))),
  });
});

export const makePeopleCustomFields = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "people_custom_fields",
    rowSchema: PeopleCustomFieldSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(CustomFieldApiSchema, "/people/custom_fields"))),
  });
});

// Without a status, the list has only pending tasks.
const taskStatuses = ["PENDING", "COMPLETED", "DISMISSED", "FAILED"];

export const makeOrganizationTasks = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "organization_tasks",
    rowSchema: OrganizationTaskSchema,
    version: "readAt",
    ...(yield* snapshot(
      Effect.forEach(taskStatuses, (status) =>
        client.list(Schema.Struct(OrganizationTaskFields), "/organizations/tasks", {
          params: { statuses: status },
          paging: { kind: "cursor", size: 100 },
        }),
      ).pipe(Effect.map((lists) => lists.flat())),
    )),
  });
});

export const makeRoles = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "roles",
    rowSchema: RoleSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(RoleFields), "/roles"))),
  });
});

export const makeWorkingLocations = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "working_locations",
    rowSchema: WorkingLocationSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(WorkingLocationFields), "/working-locations"))),
  });
});

export const makeWorkerRelationTypes = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "worker_relation_types",
    rowSchema: WorkerRelationTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(WorkerRelationTypeFields), "/hris/worker_relations/types"),
    )),
  });
});
