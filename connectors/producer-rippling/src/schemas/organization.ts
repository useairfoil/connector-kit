import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { Address, Base, field, key, Num, Optional, readAt } from "./shared";

export const CompanyFields = {
  ...Base,
  legal_entities_id: field(
    Optional(Schema.Array(Schema.String)),
    "A list of the company's entities.",
  ),
  name: field(Optional(Schema.String), "The name of the company."),
  doing_business_as_name: field(
    Optional(Schema.String),
    "The doing business as name for the company.",
  ),
  legal_name: field(Optional(Schema.String), "The legal name of the company."),
  parent_legal_entity_id: field(Optional(Schema.String), "The company's ultimate holding entity."),
  phone: field(Optional(Schema.String), "The phone number for the company."),
  physical_address: field(Optional(Address), "The physical address of the holding entity."),
  primary_email: field(
    Optional(Schema.String),
    "The email address used when registering this company.",
  ),
};

export const CompanySchema = Schema.Struct({ ...CompanyFields, readAt })
  .annotate({ description: "The company the token belongs to." })
  .pipe(Iceberg.identifier("id"));

export const LegalEntityFields = {
  ...Base,
  company_id: field(
    Optional(Schema.String),
    "The company or organization associated with the legal entity",
  ),
  country: field(
    Optional(
      Schema.Struct({
        code: field(Optional(Schema.String), "The code of the country."),
      }),
    ),
    "The country the legal entity is based in.",
  ),
  entity_level: field(Optional(Schema.String), "`PARENT`, `SUBSIDIARY` or `BRANCH`."),
  legal_name: field(Optional(Schema.String), "The legal name of the legal entity."),
  mailing_address: field(Optional(Address), "The mailing address of the legal entity."),
  management_type: field(
    Optional(Schema.String),
    "`PEO` or `EOR`, when another company employs the workers.",
  ),
  parent_id: field(Optional(Schema.String), "The parent legal entity."),
  physical_address: field(
    Optional(Address),
    "The physical address of the legal entity, if it differs from the mailing address.",
  ),
  registration_date: field(Optional(Schema.String), "The registration date of the entity."),
  tax_identifier: field(Optional(Schema.String), "The tax identifier for the legal entity."),
};

export const LegalEntitySchema = Schema.Struct({ ...LegalEntityFields, readAt })
  .annotate({ description: "Legal entities of the company, with their addresses and tax IDs." })
  .pipe(Iceberg.identifier("id"));

export const CompanyLegalEntityFields = {
  ...Base,
  company_id: field(
    Optional(Schema.String),
    "The company associated with this entity relationship.",
  ),
  country_code: field(Optional(Schema.String), "The ISO country code for the entity."),
  entity_level: field(Optional(Schema.String), "`PARENT`, `SUBSIDIARY` or `BRANCH`."),
  is_archived: field(
    Optional(Schema.Boolean),
    "True if this entity relationship has been archived.",
  ),
  is_cor: field(
    Optional(Schema.Boolean),
    "True if this entity is managed as a Contractor of Record.",
  ),
  is_eor: field(
    Optional(Schema.Boolean),
    "True if this entity is managed as an Employer of Record.",
  ),
  is_peo: field(
    Optional(Schema.Boolean),
    "True if this entity is managed as a Professional Employment Organization.",
  ),
  legal_name: field(Optional(Schema.String), "The legal name of the entity."),
  mailing_address: field(Optional(Address), "The mailing address of the entity."),
  management_type: field(Optional(Schema.String), "`EOR`, `COR` or `PEO`. Null for direct hires."),
  physical_address: field(
    Optional(Address),
    "The physical address of the entity, if it differs from the mailing address.",
  ),
  registration_date: field(Optional(Schema.String), "The registration date of the entity."),
  tax_identifier: field(Optional(Schema.String), "The tax identifier for this entity."),
};

export const CompanyLegalEntitySchema = Schema.Struct({ ...CompanyLegalEntityFields, readAt })
  .annotate({ description: "Legal entities as the Finance and Spend tools see them." })
  .pipe(Iceberg.identifier("id"));

export const CompanyLegalEntityWorkerFields = {
  ...Base,
  company_entity_id: field(
    Optional(Schema.String),
    "The worker's associated company legal entity (CER ID).",
  ),
  status: field(Optional(Schema.String), "The worker's status within the organization."),
};

export const CompanyLegalEntityWorkerSchema = Schema.Struct({
  ...CompanyLegalEntityWorkerFields,
  readAt,
})
  .annotate({ description: "Which worker belongs to which legal entity." })
  .pipe(Iceberg.identifier("id"));

export const DepartmentFields = {
  ...Base,
  name: field(Optional(Schema.String), "The name of the department."),
  department_hierarchy_id: field(
    Optional(Schema.Array(Schema.String)),
    "The identifier of departments in the department hierarchy ordered from parent department to child department.",
  ),
  parent_id: field(Optional(Schema.String), "The parent department."),
  reference_code: field(Optional(Schema.String), "Reference code of the department."),
};

export const DepartmentSchema = Schema.Struct({ ...DepartmentFields, readAt })
  .annotate({ description: "Departments and their place in the department tree." })
  .pipe(Iceberg.identifier("id"));

export const TeamFields = {
  ...Base,
  name: field(Optional(Schema.String), "The name of the team."),
  parent_id: field(Optional(Schema.String), "The parent team"),
};

export const TeamSchema = Schema.Struct({ ...TeamFields, readAt })
  .annotate({ description: "Teams and their parent teams." })
  .pipe(Iceberg.identifier("id"));

export const TitleFields = {
  ...Base,
  name: field(Optional(Schema.String), "The name of the title."),
};

export const TitleSchema = Schema.Struct({ ...TitleFields, readAt })
  .annotate({ description: "Job titles." })
  .pipe(Iceberg.identifier("id"));

export const LevelFields = {
  ...Base,
  name: field(
    Optional(Schema.String),
    "The name of the level. Must be unique within the company or organization.",
  ),
  description: field(Optional(Schema.String), "The description of the level."),
  experience_requirements: field(
    Optional(Schema.String),
    "The experience requirements for the level.",
  ),
  global_level: field(Optional(Num), "Seniority across tracks. Higher is more senior."),
  parent_id: field(Optional(Schema.String), "The parent level."),
  rank: field(Optional(Num), "The rank of the level within its track."),
  scope_of_responsibilities: field(
    Optional(Schema.String),
    "The scope of responsibilities for the level.",
  ),
  track_id: field(Optional(Schema.String), "The track associated with the level."),
};

export const LevelSchema = Schema.Struct({ ...LevelFields, readAt })
  .annotate({ description: "Job levels, by track." })
  .pipe(Iceberg.identifier("id"));

export const TrackFields = {
  ...Base,
  name: field(
    Optional(Schema.String),
    "The name of the track. Must be unique within the company or organization.",
  ),
  is_default: field(Optional(Schema.Boolean), "Whether this is the company's default track."),
  order: field(Optional(Num), "The one-based horizontal display order of the track."),
  start_global_level: field(
    Optional(Num),
    "The highest global level occupied by this track. Empty tracks return null.",
  ),
};

export const TrackSchema = Schema.Struct({ ...TrackFields, readAt })
  .annotate({ description: "Career tracks." })
  .pipe(Iceberg.identifier("id"));

export const JobFunctionFields = {
  ...Base,
  name: field(Optional(Schema.String), "Displayed name of the job function"),
};

export const JobFunctionSchema = Schema.Struct({ ...JobFunctionFields, readAt })
  .annotate({ description: "Job functions." })
  .pipe(Iceberg.identifier("id"));

export const EmploymentTypeFields = {
  ...Base,
  label: field(Optional(Schema.String), "The display label of the employment type."),
  amount_worked: field(
    Optional(Schema.String),
    "`FULL-TIME` (30 or more hours a week), `PART-TIME` or `TEMPORARY`.",
  ),
  compensation_time_period: field(Optional(Schema.String), "`SALARIED` or `HOURLY`."),
  name: field(
    Optional(Schema.String),
    "The name of the employment type for non-custom employment types.",
  ),
  type: field(Optional(Schema.String), "`EMPLOYEE` or `CONTRACTOR`."),
};

export const EmploymentTypeSchema = Schema.Struct({ ...EmploymentTypeFields, readAt })
  .annotate({ description: "Employment types, such as full-time or contractor." })
  .pipe(Iceberg.identifier("id"));

export const WorkLocationFields = {
  ...Base,
  address: field(Optional(Address), "The address for the work location."),
  name: field(Optional(Schema.String), "The name of the work location."),
};

export const WorkLocationSchema = Schema.Struct({ ...WorkLocationFields, readAt })
  .annotate({ description: "Work locations and their addresses." })
  .pipe(Iceberg.identifier("id"));

export const CustomFieldFields = {
  ...Base,
  name: field(Optional(Schema.String), "The name of the custom field."),
  type: field(Optional(Schema.String), "The data type of the custom field."),
  description: field(Optional(Schema.String), "The description of the custom field."),
  options: field(
    Optional(Schema.Array(Schema.String)),
    "The available choice values for SELECT and RADIO custom fields. Null for other field types.",
  ),
  required: field(Optional(Schema.Boolean), "Whether the custom field is required."),
};

export const CustomFieldSchema = Schema.Struct({ ...CustomFieldFields, readAt })
  .annotate({ description: "Custom fields defined on workers." })
  .pipe(Iceberg.identifier("id"));

export const BusinessPartnerFields = {
  ...Base,
  business_partner_group_id: field(
    Optional(Schema.String),
    "Identifier of business partner group the business parter is a part of",
  ),
  worker_id: field(Optional(Schema.String), "Identifier of worker who is the business partner"),
  client_group_id: field(
    Optional(Schema.String),
    "Identifier of group of workers associated with the business partner",
  ),
  client_group_member_count: field(
    Optional(Num),
    "Number of workers associated with the business partner",
  ),
};

export const BusinessPartnerSchema = Schema.Struct({ ...BusinessPartnerFields, readAt })
  .annotate({ description: "Business partners, such as an HR partner, for a group of workers." })
  .pipe(Iceberg.identifier("id"));

export const BusinessPartnerGroupFields = {
  ...Base,
  name: field(Optional(Schema.String), "Name used to identify business partner group"),
  default_business_partner_id: field(
    Optional(Schema.String),
    "Worker who partners with everyone not given a partner in the group.",
  ),
  domain: field(Optional(Schema.String), "Type of business partner group"),
};

export const BusinessPartnerGroupSchema = Schema.Struct({ ...BusinessPartnerGroupFields, readAt })
  .annotate({ description: "Groups of business partners by domain." })
  .pipe(Iceberg.identifier("id"));

export const BusinessStructurePathFields = {
  ...Base,
  job_codes_id: field(
    Optional(Schema.Array(Schema.String)),
    "Ordered list of Job code IDs from top to bottom.",
  ),
  name: field(Optional(Schema.String), "Name of the path (e.g. 'SF Office > Coffee > Barista')."),
  parent_id: field(
    Optional(Schema.String),
    "Id of the parent BusinessStructurePath. None for root path.",
  ),
};

export const BusinessStructurePathSchema = Schema.Struct({ ...BusinessStructurePathFields, readAt })
  .annotate({ description: "Paths in the company's business structure." })
  .pipe(Iceberg.identifier("id"));

export const JobDimensionFields = {
  ...Base,
  name: field(Optional(Schema.String), "The name of the job dimension"),
  external_id: field(
    Optional(Schema.String),
    "The unique identifier of the job dimension in a third party system",
  ),
  group_id: field(Optional(Schema.String), "The ID of the dimension roster group."),
  includes_custom_location: field(
    Optional(Schema.Boolean),
    "Whether the job dimension includes codes related to a custom location. Only one dimension can have this set to true.",
  ),
  org_attribute_associations: field(
    Optional(Schema.Array(Schema.String)),
    "Organizational attributes associated with the job dimension.",
  ),
  roster_type: field(
    Optional(Schema.String),
    "`PER_DIMENSION`: one group for the whole dimension. `PER_JOB_CODE`: one group per job code.",
  ),
};

export const JobDimensionSchema = Schema.Struct({ ...JobDimensionFields, readAt })
  .annotate({ description: "Job dimensions, which group job codes." })
  .pipe(Iceberg.identifier("id"));

export const JobCodeFields = {
  ...Base,
  job_dimension_id: field(
    Optional(Schema.String),
    "The ID of the job dimension this job code belongs to.",
  ),
  name: field(Optional(Schema.String), "The name of the job dimension."),
  custom_location: field(
    Optional(
      Schema.Struct({
        address: field(Optional(Address), "The address of the custom location."),
      }),
    ),
    "Location used for US payroll taxes when working this job code.",
  ),
  department_id: field(Optional(Schema.String), "The department associated with the job code."),
  external_id: field(
    Optional(Schema.String),
    "The unique identifier of the job code in an outside system.",
  ),
  group_id: field(Optional(Schema.String), "The ID of the job roster group."),
  is_archived: field(Optional(Schema.Boolean), "Whether this job code is archived."),
  pay_rate: field(Optional(Num), "Pay rate, when the dimension has the `PAY_RATE` attribute."),
  pay_rate_exceptions_id: field(
    Optional(Schema.Array(Schema.String)),
    "Pay rate overrides id for the job based on exception dimension values.",
  ),
  work_location_id: field(
    Optional(Schema.String),
    "The work location associated with the job code.",
  ),
};

export const JobCodeSchema = Schema.Struct({ ...JobCodeFields, readAt })
  .annotate({ description: "Job codes, by job dimension." })
  .pipe(Iceberg.identifier("id"));

export const JobPayRateExceptionFields = {
  ...Base,
  exception_dimension_id: field(
    Optional(Schema.String),
    "ID of the record the exception applies to, of the kind in `exception_dimension_type`.",
  ),
  job_code_id: field(
    Optional(Schema.String),
    "Identifier of Job for which exception is configured.",
  ),
  pay_rate: field(
    Optional(Num),
    "The pay rate for exception on job_code_id and exception_dimension_id combination",
  ),
  exception_dimension_type: field(
    Optional(Schema.String),
    "Type of dimension on which exception is configured",
  ),
};

export const JobPayRateExceptionSchema = Schema.Struct({ ...JobPayRateExceptionFields, readAt })
  .annotate({ description: "Pay rates that apply to a job code instead of the usual rate." })
  .pipe(Iceberg.identifier("id"));

export const LocationFactorFields = {
  ...Base,
  adjustment_factor: field(Optional(Num), "Compensation adjustment percentage"),
  country: field(
    Optional(
      Schema.Struct({
        code: field(Optional(Schema.String), "The code of the country."),
      }),
    ),
    "Country information set to the country code",
  ),
  display_name: field(Optional(Schema.String), "Human-readable name for the location factor"),
  labour_bucket: field(
    Optional(Schema.String),
    'The labor market category (e.g., "Engineering", "Marketing", "Sales")',
  ),
};

export const LocationFactorSchema = Schema.Struct({ ...LocationFactorFields, readAt })
  .annotate({ description: "Location factors used for pay by location." })
  .pipe(Iceberg.identifier("id"));

export const SupergroupFields = {
  ...Base,
  allow_non_employees: field(Optional(Schema.Boolean), "Whether the group allows non employees"),
  app_owner_id: field(Optional(Schema.String), "The id of the group's app owner."),
  can_override_role_states: field(
    Optional(Schema.Boolean),
    "Whether the group can override role states",
  ),
  cumulatively_exhaustive_default: field(
    Optional(Schema.Boolean),
    "Whether the group is the cumulatively exhaustive default",
  ),
  description: field(Optional(Schema.String), "The group's description."),
  display_name: field(Optional(Schema.String), "The group's display name."),
  group_type: field(Optional(Schema.String), "The group type"),
  ignore_prov_group_matching: field(
    Optional(Schema.Boolean),
    "Whether to ignore provisioning group matching when determining group membership",
  ),
  include_terminated: field(Optional(Schema.Boolean), "Whether the group include terminated roles"),
  is_invisible: field(Optional(Schema.Boolean), "Whether the group is invisible"),
  mutually_exclusive_key: field(Optional(Schema.String), "The group's mutually exclusive key"),
  name: field(Optional(Schema.String), "The group's name."),
  parent: field(Optional(Schema.String), "The group's parent."),
  priority: field(Optional(Num), "The group's priority when calculating mutual exclusivity"),
  read_only: field(Optional(Schema.Boolean), "Whether the group is read only."),
  sub_group_type: field(Optional(Schema.String), "The sub group type"),
};

export const SupergroupSchema = Schema.Struct({ ...SupergroupFields, readAt })
  .annotate({ description: "Supergroups: saved groups of workers used by apps and policies." })
  .pipe(Iceberg.identifier("id"));

export const SupergroupMemberFields = {
  ...Base,
  full_name: field(Optional(Schema.String), "The group member's full name."),
  work_email: field(Optional(Schema.String), "The group member's associated work email address."),
  worker_id: field(
    Optional(Schema.String),
    "The worker's identifier associated with this group member.",
  ),
};

export const SupergroupMemberSchema = Schema.Struct({
  ...SupergroupMemberFields,
  group_id: field(Schema.String, "Supergroup ID."),
  key,
  readAt,
})
  .annotate({ description: "Members of each supergroup." })
  .pipe(Iceberg.identifier("key"));
