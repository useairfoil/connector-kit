import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  BusinessPartnerFields,
  BusinessPartnerGroupFields,
  BusinessPartnerGroupSchema,
  BusinessPartnerSchema,
  BusinessStructurePathFields,
  BusinessStructurePathSchema,
  CompanyFields,
  CompanyLegalEntityFields,
  CompanyLegalEntitySchema,
  CompanyLegalEntityWorkerFields,
  CompanyLegalEntityWorkerSchema,
  CompanySchema,
  CustomFieldFields,
  CustomFieldSchema,
  DepartmentFields,
  DepartmentSchema,
  EmploymentTypeFields,
  EmploymentTypeSchema,
  JobCodeFields,
  JobCodeSchema,
  JobDimensionFields,
  JobDimensionSchema,
  JobFunctionFields,
  JobFunctionSchema,
  JobPayRateExceptionFields,
  JobPayRateExceptionSchema,
  LegalEntityFields,
  LegalEntitySchema,
  LevelFields,
  LevelSchema,
  LocationFactorFields,
  LocationFactorSchema,
  SupergroupFields,
  SupergroupMemberFields,
  SupergroupMemberSchema,
  SupergroupSchema,
  TeamFields,
  TeamSchema,
  TitleFields,
  TitleSchema,
  TrackFields,
  TrackSchema,
  WorkLocationFields,
  WorkLocationSchema,
} from "../schemas/organization";
import { IdOnly, perParentRows, daily, type ResourceContext, snapshot } from "./shared";

export const makeCompanies = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "companies",
    rowSchema: CompanySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(CompanyFields), "/companies/"))),
  });
});

export const makeLegalEntities = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "legal_entities",
    rowSchema: LegalEntitySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(LegalEntityFields), "/legal-entities/"))),
  });
});

export const makeCompanyLegalEntities = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "company_legal_entities",
    rowSchema: CompanyLegalEntitySchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(CompanyLegalEntityFields), "/company-legal-entities/"),
    )),
  });
});

export const makeCompanyLegalEntityWorkers = Effect.fnUntraced(function* ({
  client,
}: ResourceContext) {
  return Resource.entity({
    name: "company_legal_entity_workers",
    rowSchema: CompanyLegalEntityWorkerSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(CompanyLegalEntityWorkerFields), "/company-legal-entity-workers/"),
    )),
  });
});

export const makeDepartments = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "departments",
    rowSchema: DepartmentSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(DepartmentFields), "/departments/"))),
  });
});

export const makeTeams = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "teams",
    rowSchema: TeamSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(TeamFields), "/teams/"))),
  });
});

export const makeTitles = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "titles",
    rowSchema: TitleSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(TitleFields), "/titles/"))),
  });
});

export const makeLevels = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "levels",
    rowSchema: LevelSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(LevelFields), "/levels/"))),
  });
});

export const makeTracks = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "tracks",
    rowSchema: TrackSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(TrackFields), "/tracks/"))),
  });
});

export const makeJobFunctions = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "job_functions",
    rowSchema: JobFunctionSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(JobFunctionFields), "/job-functions/"))),
  });
});

export const makeEmploymentTypes = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "employment_types",
    rowSchema: EmploymentTypeSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(EmploymentTypeFields), "/employment-types/"))),
  });
});

export const makeWorkLocations = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "work_locations",
    rowSchema: WorkLocationSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(WorkLocationFields), "/work-locations/"))),
  });
});

export const makeCustomFields = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "custom_fields",
    rowSchema: CustomFieldSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(CustomFieldFields), "/custom-fields/"))),
  });
});

export const makeBusinessPartners = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "business_partners",
    rowSchema: BusinessPartnerSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(BusinessPartnerFields), "/business-partners/"))),
  });
});

export const makeBusinessPartnerGroups = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "business_partner_groups",
    rowSchema: BusinessPartnerGroupSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(BusinessPartnerGroupFields), "/business-partner-groups/"),
    )),
  });
});

export const makeBusinessStructurePaths = Effect.fnUntraced(function* ({
  client,
}: ResourceContext) {
  return Resource.entity({
    name: "business_structure_paths",
    rowSchema: BusinessStructurePathSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(BusinessStructurePathFields), "/business-structure-paths/"),
    )),
  });
});

export const makeJobDimensions = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "job_dimensions",
    rowSchema: JobDimensionSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(JobDimensionFields), "/job-dimensions/"))),
  });
});

export const makeJobCodes = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "job_codes",
    rowSchema: JobCodeSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(JobCodeFields), "/job-codes/"))),
  });
});

export const makeJobPayRateExceptions = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "job_pay_rate_exceptions",
    rowSchema: JobPayRateExceptionSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(JobPayRateExceptionFields), "/job-pay-rate-exceptions/"),
    )),
  });
});

export const makeLocationFactors = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "location_factors",
    rowSchema: LocationFactorSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(LocationFactorFields), "/location-factors/"))),
  });
});

export const makeSupergroups = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "supergroups",
    rowSchema: SupergroupSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(SupergroupFields), "/supergroups/"))),
  });
});

export const makeSupergroupMembers = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  const read = perParentRows(client.list(IdOnly, "/supergroups/"), (group) =>
    client
      .list(Schema.Struct(SupergroupMemberFields), `/supergroups/${group.id}/members/`)
      .pipe(
        Effect.map((rows) =>
          rows.map((row) => ({ ...row, group_id: group.id, key: `${group.id}:${row.id}` })),
        ),
      ),
  );
  return Resource.entity({
    name: "supergroup_members",
    rowSchema: SupergroupMemberSchema,
    version: "readAt",
    ...(yield* snapshot(read.rows, daily, read.check)),
  });
});
