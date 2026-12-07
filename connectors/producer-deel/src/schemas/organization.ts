import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

export const OrganizationFields = {
  id: field(Schema.String, "Organization ID."),
  name: field(Schema.String, "Organization name."),
};

export const OrganizationSchema = Schema.Struct({
  ...OrganizationFields,
  readAt,
})
  .annotate({
    description: "Deel organizations the token can read. Usually one.",
  })
  .pipe(Iceberg.identifier("id"));

export const LegalEntityFields = {
  id: field(Schema.String, "Legal entity ID."),
  name: field(Optional(Schema.String), "Legal entity name."),
  phone: field(Optional(Schema.String), "Phone number."),
  status: field(
    Optional(Schema.String),
    "Status, such as `active`, `draft`, `processing`, `pending_verification` or `archived`.",
  ),
  vat_id: field(Optional(Schema.String), "VAT ID."),
  address: field(
    Optional(
      Schema.Struct({
        zip: field(Optional(Schema.String), "Postal code."),
        city: field(Optional(Schema.String), "City."),
        state: field(Optional(Schema.String), "State."),
        street: field(Optional(Schema.String), "Street."),
        country: field(Optional(Schema.String), "Country code."),
      }),
    ),
    "Registered address.",
  ),
  country: field(Optional(Schema.String), "Country code of the legal entity."),
  created_at: field(Optional(Timestamp), "Time the legal entity was created."),
  sic_number: field(Optional(Schema.String), "SIC industry code."),
  updated_at: field(Optional(Timestamp), "Time the legal entity last changed."),
  archived_at: field(Optional(Timestamp), "Time the legal entity was archived."),
  entity_type: field(Optional(Schema.String), "Entity type."),
  industry_name: field(Optional(Schema.String), "Industry name."),
  entity_subtype: field(Optional(Schema.String), "Entity subtype."),
  registrationNumber: field(Optional(Schema.String), "Company registration number."),
};

export const LegalEntitySchema = Schema.Struct({ ...LegalEntityFields, readAt })
  .annotate({
    description: "Legal entities that contracts, invoices and payroll belong to.",
  })
  .pipe(Iceberg.identifier("id"));

export const TeamFields = {
  id: field(Schema.String, "Team ID."),
  name: field(Schema.String, "Team name."),
};

export const TeamSchema = Schema.Struct({ ...TeamFields, readAt })
  .annotate({
    description: "Teams in the organization. Contracts point to them.",
  })
  .pipe(Iceberg.identifier("id"));

export const DepartmentFields = {
  id: field(Schema.String, "Department ID."),
  name: field(Schema.String, "Department name."),
  parent: field(Optional(Schema.String), "Parent department ID, if any."),
};

export const DepartmentSchema = Schema.Struct({ ...DepartmentFields, readAt })
  .annotate({
    description: "Departments in the organization. People point to them.",
  })
  .pipe(Iceberg.identifier("id"));

export const GroupFields = {
  id: field(Schema.String, "Group ID."),
  name: field(Optional(Schema.String), "Group name."),
  status: field(Optional(Schema.String), "Status: `active` or `archived`."),
  managers: field(Optional(Schema.Finite), "Number of managers of the group."),
  created_at: field(Optional(Timestamp), "Time the group was created."),
  updated_at: field(Optional(Timestamp), "Time the group last changed."),
  archived_at: field(Optional(Timestamp), "Time the group was archived."),
  external_metadata: field(Schema.optionalKey(Json), "Extra data from other systems, as JSON."),
};

export const GroupSchema = Schema.Struct({ ...GroupFields, readAt })
  .annotate({
    description: "Groups, including archived ones. Admins use them to split access.",
  })
  .pipe(Iceberg.identifier("id"));

export const ManagerFields = {
  id: field(Schema.String, "Manager ID."),
  email: field(Optional(Schema.String), "Email."),
  last_name: field(Optional(Schema.String), "Last name."),
  first_name: field(Optional(Schema.String), "First name."),
};

export const ManagerSchema = Schema.Struct({ ...ManagerFields, readAt })
  .annotate({ description: "People who manage others in the organization." })
  .pipe(Iceberg.identifier("id"));

export const OrganizationStructureFields = {
  id: field(Schema.String, "Org structure ID."),
  name: field(Optional(Schema.String), "Name."),
  type: field(Optional(Schema.String), "Type."),
  roles: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "Role ID."),
          name: field(Optional(Schema.String), "Role name."),
        }),
      ),
    ),
    "Roles in the structure.",
  ),
  teams: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "Team ID."),
          name: field(Optional(Schema.String), "Team name."),
          parent: field(Optional(Schema.String), "Name of the parent team."),
          children: field(Schema.optionalKey(Json), "Child teams, as JSON."),
          created_at: field(Optional(Timestamp), "Time the team was created."),
          name_route: field(Optional(Schema.String), "Path of team names from the top."),
          external_id: field(Optional(Schema.String), "ID in another system."),
        }),
      ),
    ),
    "Top-level teams in the structure.",
  ),
  editable: field(Optional(Schema.Boolean), "Whether the token's user can edit it."),
  created_at: field(Optional(Timestamp), "Time the structure was created."),
  external_id: field(Optional(Schema.String), "ID in another system."),
  teams_count: field(Optional(Schema.Int), "Number of teams."),
  enable_roles: field(Optional(Schema.Boolean), "Whether roles are on."),
  is_multiselect: field(Optional(Schema.Boolean), "Whether a person can be in more than one team."),
};

export const OrganizationStructureSchema = Schema.Struct({
  ...OrganizationStructureFields,
  readAt,
})
  .annotate({
    description: "Org structures from Deel HR, with their teams and roles.",
  })
  .pipe(Iceberg.identifier("id"));

/** The same shape for contract and people custom field definitions. */
export const CustomFieldFields = {
  id: field(Schema.String, "Custom field ID."),
  name: field(Optional(Schema.String), "Name."),
  type: field(
    Optional(
      Schema.Struct({
        name: field(Optional(Schema.String), "Data type, such as `text`, `list` or `currency`."),
        currency: field(Optional(Schema.String), "Fixed currency code, if any."),
        is_fixed: field(Optional(Schema.Boolean), "Whether only the amount can change."),
        options: field(Optional(Schema.Array(Schema.String)), "Choices of a list field."),
      }),
    ),
    "Data type and its settings.",
  ),
  settings: field(
    Optional(
      Schema.Struct({
        access: field(
          Optional(
            Schema.Struct({
              provided_by: field(Optional(Schema.String), "Who fills it in."),
              is_sensitive: field(Optional(Schema.Boolean), "Whether it is sensitive."),
              group_permission_set: field(Optional(Schema.String), "Permission set ID."),
            }),
          ),
          "Who can see and fill it in.",
        ),
        required: field(Optional(Schema.Boolean), "Whether it is required."),
        countries: field(Optional(Schema.Array(Schema.String)), "Countries it applies to."),
        is_enabled: field(Optional(Schema.Boolean), "Whether it is on."),
        worker_types: field(Optional(Schema.Array(Schema.String)), "Worker types it applies to."),
      }),
    ),
    "Rules for the field.",
  ),
  placement: field(Optional(Schema.String), "Where it shows in Deel."),
  created_at: field(Optional(Timestamp), "Time it was created."),
  description: field(Optional(Schema.String), "Description."),
};

export const ContractCustomFieldSchema = Schema.Struct({
  ...CustomFieldFields,
  readAt,
})
  .annotate({ description: "Custom fields defined for contracts." })
  .pipe(Iceberg.identifier("id"));

export const PeopleCustomFieldSchema = Schema.Struct({
  ...CustomFieldFields,
  readAt,
})
  .annotate({ description: "Custom fields defined for people." })
  .pipe(Iceberg.identifier("id"));

export const OrganizationTaskFields = {
  id: field(Schema.String, "ID."),
  status: field(
    Optional(Schema.String),
    "Current status of the task: `PENDING`, `COMPLETED`, `DISMISSED`, `FAILED`.",
  ),
  category: field(Optional(Schema.String), "Category of the task."),
  due_date: field(Optional(Timestamp), "When the task is due."),
  assignees: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(
            Schema.String,
            "Public identifier of the assignee (HRIS profile OID or profile public_id).",
          ),
          email: field(Optional(Schema.String), "Assignee's email address."),
          last_name: field(Optional(Schema.String), "Assignee's last name."),
          first_name: field(Optional(Schema.String), "Assignee's first name."),
        }),
      ),
    ),
    "List of users assigned to this task.",
  ),
  created_at: field(Optional(Timestamp), "When the task was created."),
  expired_at: field(Optional(Timestamp), "When the task expires, if set."),
  description: field(Optional(Schema.String), "Detailed description of the task."),
  external_id: field(
    Optional(Schema.String),
    "External reference ID, if the task was created with one.",
  ),
  resolved_at: field(Optional(Timestamp), "When the task was resolved (completed or dismissed)."),
  display_name: field(Optional(Schema.String), "Human-readable title of the task."),
};

export const OrganizationTaskSchema = Schema.Struct({ ...OrganizationTaskFields, readAt })
  .annotate({ description: "Tasks for the organization's admins, every status." })
  .pipe(Iceberg.identifier("id"));

export const RoleFields = {
  id: field(Long, "ID of the role."),
  name: field(Schema.String, "Name of the role."),
  scope: field(Schema.String, "Scope of the role, which can define the level of access."),
  hrisOrgStructureId: field(
    Optional(Schema.String),
    "HRIS (Human Resource Information System) organization structure ID associated with the role, if applicable.",
  ),
};

export const RoleSchema = Schema.Struct({ ...RoleFields, readAt })
  .annotate({ description: "Permission roles of the organization." })
  .pipe(Iceberg.identifier("id"));

export const WorkingLocationFields = {
  id: field(Long, "ID."),
  name: field(Schema.String, "Name of the working location."),
};

export const WorkingLocationSchema = Schema.Struct({ ...WorkingLocationFields, readAt })
  .annotate({ description: "Working locations of the organization." })
  .pipe(Iceberg.identifier("id"));

export const WorkerRelationTypeFields = {
  id: field(Schema.String, "ID of the relation type."),
  child_name: field(Optional(Schema.String), "Name of the secondary party in the relationship."),
  is_default: field(Optional(Schema.Boolean), "Whether this relation is default or not."),
  external_id: field(Optional(Schema.String), "Custom ID for the relation type."),
  parent_name: field(Optional(Schema.String), "Name of the primary party in the relationship."),
};

export const WorkerRelationTypeSchema = Schema.Struct({ ...WorkerRelationTypeFields, readAt })
  .annotate({ description: "Kinds of relations between workers, such as manager and report." })
  .pipe(Iceberg.identifier("id"));
