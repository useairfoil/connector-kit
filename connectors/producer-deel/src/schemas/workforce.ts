import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, readAt, Timestamp } from "./shared";

export const ContractFields = {
  id: field(Schema.String, "UUID of the contract."),
  type: field(Schema.String, "Type of a contract."),
  scale: field(Optional(Schema.String), "Payment scale (e.g., hourly, weekly, monthly, etc.)."),
  title: field(Schema.String, "Title of the contract."),
  client: field(
    Schema.Struct({
      team: field(
        Optional(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            name: field(Schema.NullOr(Schema.String), "Name of a team."),
          }),
        ),
        "Team information for the client.",
      ),
      legal_entity: field(
        Optional(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            name: field(Schema.NullOr(Schema.String), "Name of the legal entity."),
          }),
        ),
        "Legal entity information for the client.",
      ),
    }),
    "Client information associated with the contract.",
  ),
  status: field(Schema.String, "Status of a contract in Deel workflow."),
  worker: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        email: field(Optional(Schema.String), "User's email address."),
        image: field(Optional(Schema.String), "URL of the worker's profile image."),
        country: field(Optional(Schema.String), "Country of the worker."),
        full_name: field(Optional(Schema.String), "Full name of the worker."),
        nationality: field(Optional(Schema.String), "Nationality of the worker."),
        date_of_birth: field(
          Optional(Schema.String),
          "Date of birth of the worker in YYYY-MM-DD format, or an empty string when not known.",
        ),
        alternate_email: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                email: field(Optional(Schema.String), "User's email address."),
                isVerified: field(
                  Optional(Schema.Boolean),
                  "Whether the alternate email address is verified.",
                ),
              }),
            ),
          ),
          "List of alternate email addresses.",
        ),
      }),
    ),
    "Worker information associated with the contract.",
  ),
  division: field(
    Optional(Schema.String),
    "Division the worker belongs to on a Global Payroll contract.",
  ),
  location: field(Optional(Schema.String), "Location name of a Global Payroll contract."),
  created_at: field(Schema.NullOr(Timestamp), "Time the contract was created."),
  signatures: field(
    Schema.Struct({
      client_signed_at: field(Schema.NullOr(Timestamp), "Time the client signed the contract."),
      worker_signature: field(Schema.NullOr(Schema.String), "Worker's signature."),
      worker_signed_at: field(Schema.NullOr(Timestamp), "Time the worker signed the contract."),
    }),
    "Signature information for the contract.",
  ),
  updated_at: field(Optional(Timestamp), "Time the contract was last updated."),
  external_id: field(
    Optional(Schema.String),
    "Unique identifier for the object provided by an external system.",
  ),
  invitations: field(
    Schema.Struct({
      client_email: field(Optional(Schema.String), "Email address of the client to invite."),
      worker_email: field(Optional(Schema.String), "Email address of the worker to invite."),
    }),
    "Details of invitations sent for signing the contract.",
  ),
  is_archived: field(Schema.Boolean, "Whether the contract is archived."),
  is_shielded: field(Schema.Boolean, "Whether the contract is shielded."),
  who_reports: field(
    Optional(Schema.String),
    "Indicates who is responsible for providing regular reports: `both`, `client`, `contractor`.",
  ),
  cost_centers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(Optional(Schema.String), "Cost center name."),
          number: field(Optional(Schema.String), "Cost center number."),
          allocation_percentage: field(
            Optional(Schema.Finite),
            "Percentage of the cost center allocation.",
          ),
        }),
      ),
    ),
    "List of cost centers associated with the contract.",
  ),
  product_area: field(Schema.optionalKey(Json), "Product area code of a Global Payroll contract."),
  custom_fields: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "Public identifier of the custom field."),
          name: field(Optional(Schema.String), "Name of the custom field."),
          value: field(Optional(Schema.String), "Value of the custom field for this contract."),
        }),
      ),
    ),
    "Contract-level custom fields.",
  ),
  notice_period: field(
    Optional(Schema.Finite),
    "Number of days required to give notice before terminating the contract.",
  ),
  fte_percentage: field(Optional(Schema.Finite), "Full time percentage."),
  termination_date: field(Schema.NullOr(Timestamp), "Date when the contract is terminated."),
  employment_details: field(
    Optional(
      Schema.Struct({
        non_compete_clause: field(
          Optional(Schema.Boolean),
          "Non-compete clause state on the active EOR SOW.",
        ),
        non_solicitation_clause: field(
          Optional(Schema.Boolean),
          "Non-solicitation clause state on the active EOR SOW.",
        ),
      }),
    ),
    "Employment-related details for the contract.",
  ),
  block_contract_countersign_until_deposit_paid: field(
    Optional(Schema.Boolean),
    "Whether countersigning an EOR contract is blocked until its deposit invoice is paid.",
  ),
};

export const ContractSchema = Schema.Struct({ ...ContractFields, readAt })
  .annotate({
    description:
      "Contracts of every worker type: contractor, EOR, Global Payroll and direct employees.",
  })
  .pipe(Iceberg.identifier("id"));

export const PersonFields = {
  id: field(Schema.String, "ID."),
  state: field(Optional(Schema.String), "State of the employee."),
  emails: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          type: field(Optional(Schema.String), "Type of email."),
          value: field(Optional(Schema.String), "Email address."),
        }),
      ),
    ),
    "Array of the employee's email addresses.",
  ),
  country: field(Optional(Schema.String), "Country of the employee."),
  is_pwac: field(
    Optional(Schema.Boolean),
    "Whether the worker is a Person Without a Contract (PWAC).",
  ),
  timezone: field(Optional(Schema.String), "Timezone of the employee."),
  addresses: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          region: field(Optional(Schema.String), "Region code."),
          country: field(Optional(Schema.String), "Country code."),
          lineTwo: field(Optional(Schema.String), "Second address line."),
          locality: field(Optional(Schema.String), "Locality name."),
          postalCode: field(Optional(Schema.String), "Postal code."),
          streetAddress: field(Optional(Schema.String), "Street and number."),
        }),
      ),
    ),
    "Array of address objects containing the employee's physical addresses.",
  ),
  full_name: field(Optional(Schema.String), "Full name of the employee."),
  job_title: field(Optional(Schema.String), "Job title of the employee."),
  last_name: field(Optional(Schema.String), "Last name of the employee."),
  seniority: field(Optional(Schema.String), "Seniority level of the employee."),
  worker_id: field(Optional(Schema.String), "Worker ID of the employee."),
  birth_date: field(Optional(Schema.String), "Birth date of the employee."),
  created_at: field(Optional(Timestamp), "Creation timestamp of the employee record."),
  department: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        name: field(Optional(Schema.String), "Name of the department."),
        parent: field(Optional(Schema.String), "Parent department name."),
      }),
    ),
    "Department of the employee.",
  ),
  first_name: field(Optional(Schema.String), "First name of the employee."),
  start_date: field(Optional(Schema.String), "Date the employee started working."),
  updated_at: field(Optional(Timestamp), "Time."),
  employments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          name: field(Optional(Schema.String), "Name of the employee."),
          team: field(
            Optional(
              Schema.Struct({
                id: field(Optional(Schema.String), "Refers to Groups in the platform."),
                name: field(Optional(Schema.String), "Team name."),
              }),
            ),
            "Team to which the employee belongs.",
          ),
          email: field(Optional(Schema.String), "Work email of the employee."),
          state: field(Optional(Schema.String), "State of employment."),
          country: field(Optional(Schema.String), "Country of employment."),
          payment: field(
            Optional(
              Schema.Struct({
                rate: field(Optional(Schema.String), "Payment rate."),
                scale: field(
                  Optional(Schema.String),
                  "Payment scale (e.g., hourly, weekly, monthly, etc.).",
                ),
                currency: field(
                  Optional(Schema.String),
                  "Currency code (ISO 4217) for the payment.",
                ),
                contract_name: field(
                  Optional(Schema.String),
                  "Name of the contract associated with the payment.",
                ),
              }),
            ),
            "Payment information for the employment, including rate, scale, currency, and associated contract name.",
          ),
          is_ended: field(Optional(Schema.Boolean), "Whether the employment has ended."),
          timezone: field(Optional(Schema.String), "Timezone of the employment."),
          job_title: field(Optional(Schema.String), "Job title of the employment."),
          seniority: field(Optional(Schema.String), "Seniority level of the employment."),
          start_date: field(Optional(Schema.String), "Start date of the employment."),
          work_email: field(Optional(Schema.String), "Work email of the employment."),
          hiring_type: field(Optional(Schema.String), "Type of hiring of the employment."),
          hiring_status: field(Optional(Schema.String), "Current hiring status of the employment."),
          band_placement: field(
            Optional(Schema.String),
            "Where the employee falls in their compensation band.",
          ),
          completion_date: field(
            Optional(Schema.String),
            "Completion date of the employment contract.",
          ),
          contract_status: field(Optional(Schema.String), "Status of the employment contract."),
          employee_number: field(
            Optional(Schema.String),
            "Employee number set for this employment.",
          ),
          voluntarily_left: field(
            Optional(Schema.Boolean),
            "Whether the employee voluntarily left the employment.",
          ),
          comparative_ratio: field(
            Optional(Schema.Finite),
            "Number comparing an employee's compensation to the band midpoint.",
          ),
          contract_coverage: field(Optional(Schema.String), "Coverage of the employment contract."),
          new_hiring_status: field(Optional(Schema.String), "New hiring status of the employment."),
          client_legal_entity: field(
            Optional(
              Schema.Struct({
                id: field(Optional(Schema.String), "ID."),
                name: field(Optional(Schema.String), "Name of the client legal entity."),
              }),
            ),
            "Client legal entity associated with this employment contract.",
          ),
          has_eor_termination: field(
            Optional(Schema.Boolean),
            "Whether the employment has an EOR termination.",
          ),
          compensation_band_id: field(
            Optional(Schema.String),
            "Employee's assigned compensation band.",
          ),
          contract_is_archived: field(
            Optional(Schema.Boolean),
            "Whether the employment contract is archived.",
          ),
          termination_last_day: field(
            Optional(Timestamp),
            "Last day of work mentioned on the contract termination.",
          ),
          contract_has_contractor: field(
            Optional(Schema.Boolean),
            "Whether the contract has a contractor.",
          ),
          is_user_contract_deleted: field(
            Optional(Schema.Boolean),
            "Whether the user contract is deleted.",
          ),
          hris_direct_employee_invitation: field(
            Optional(
              Schema.Struct({
                oid: field(Optional(Schema.String), "ID."),
                status: field(Optional(Schema.String), "HRIS direct employee invitation status."),
                send_at: field(Optional(Timestamp), "HRIS direct employee invitation send date."),
                timezone: field(
                  Optional(Schema.String),
                  "HRIS direct employee invitation timezone.",
                ),
              }),
            ),
            "HRIS direct employee invitation status.",
          ),
        }),
      ),
    ),
    "Array of employment records associated with the employee, including contract details, team information, payment details, and employment status.",
  ),
  external_id: field(Optional(Schema.String), "External ID of the employee."),
  hiring_type: field(Optional(Schema.String), "Type of hiring of the employee."),
  middle_name: field(Optional(Schema.String), "Middle name of the employee."),
  hiring_status: field(Optional(Schema.String), "Current hiring status of the employee."),
  nationalities: field(Optional(Schema.Array(Schema.String)), "Nationality of the employee."),
  person_status: field(Optional(Schema.String), "Lifecycle status of the person (worker profile)."),
  work_location: field(Optional(Schema.String), "Work location of the employee."),
  direct_manager: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        last_name: field(Optional(Schema.String), "Last name of the manager."),
        worker_id: field(Optional(Schema.Finite), "Worker ID of the manager."),
        first_name: field(Optional(Schema.String), "First name of the manager."),
        work_email: field(Optional(Schema.String), "Work email of the manager."),
      }),
    ),
    "Direct manager of the employee.",
  ),
  direct_reports: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          last_name: field(Optional(Schema.String), "Last name of the direct report."),
          first_name: field(Optional(Schema.String), "First name of the direct report."),
          work_email: field(Optional(Schema.String), "Work email of the direct report."),
        }),
      ),
    ),
    "Direct reports to the employee.",
  ),
  completion_date: field(Optional(Schema.String), "Completion date of the task or project."),
  new_hiring_status: field(Optional(Schema.String), "New hiring status of the employee."),
  client_legal_entity: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        name: field(Optional(Schema.String), "Name of the client legal entity."),
      }),
    ),
    "Primary client legal entity associated with the employee.",
  ),
  preferred_last_name: field(Optional(Schema.String), "Preferred last name of the employee."),
  direct_reports_count: field(Optional(Schema.Int), "Count of direct reports to the employee."),
  preferred_first_name: field(Optional(Schema.String), "Preferred first name of the employee."),
  hris_organization_user_id: field(
    Optional(Schema.String),
    "HRIS Organization User ID of the employee.",
  ),
  active_worker_termination_status: field(
    Optional(Schema.String),
    "Status of the active worker termination.",
  ),
  direct_employee_termination_last_day: field(
    Optional(Timestamp),
    "Last day of work mentioned on the primary contract termination.",
  ),
};

export const PersonSchema = Schema.Struct({ ...PersonFields, readAt })
  .annotate({
    description: "People: employees and contractors, with their jobs, managers and employments.",
  })
  .pipe(Iceberg.identifier("id"));

export const OnboardingFields = {
  name: field(Optional(Schema.String), "Name associated with the onboarding."),
  worker: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "HRIS profile identifier of the worker."),
        name: field(Optional(Schema.String), "Full name of the worker."),
        job_title: field(Optional(Schema.String), "Job title on the contract."),
        avatar_url: field(Optional(Schema.String), "Avatar URL of the worker."),
        is_entity_contractor: field(
          Optional(Schema.Boolean),
          "Whether a contractor is engaged through a company rather than as an individual.",
        ),
        is_contractor_of_record: field(
          Optional(Schema.Boolean),
          "Whether a contractor is engaged through Contractor of Record.",
        ),
      }),
    ),
    "Worker being onboarded.",
  ),
  country: field(
    Optional(
      Schema.Struct({
        code: field(Optional(Schema.String), "ISO 3166-1 alpha-2 country code."),
        name: field(Optional(Schema.String), "Country display name."),
      }),
    ),
    "Country of the contract.",
  ),
  profile: field(
    Optional(
      Schema.Struct({
        pic_url: field(
          Optional(Schema.String),
          "Avatar URL of the worker, the same value as `worker.avatar_url`.",
        ),
      }),
    ),
    "Only when the worker has an avatar.",
  ),
  contract: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID of the contract."),
        eor: field(
          Optional(
            Schema.Struct({
              is_unassigned_candidate: field(
                Optional(Schema.Boolean),
                "Whether the candidate still waits to be assigned through the Deel interview process.",
              ),
              has_additional_active_eor_contracts: field(
                Optional(Schema.Boolean),
                "Whether the employee has other active EOR contracts.",
              ),
            }),
          ),
          "Only for an EOR contract.",
        ),
        is_pwac: field(
          Optional(Schema.Boolean),
          "Whether the worker is a person without a contract.",
        ),
        effective_date: field(Optional(Schema.String), "Effective date of the contract."),
        global_payroll: field(
          Optional(
            Schema.Struct({
              has_direct_employee_app: field(
                Optional(Schema.Boolean),
                "Whether the employee has access to the app.",
              ),
            }),
          ),
          "Only for a Global Payroll direct employee.",
        ),
        offer_letter_id: field(
          Optional(Schema.String),
          "Only for an EOR contract with an offer letter.",
        ),
      }),
    ),
    "Contract associated with the onboarding.",
  ),
  progress: field(
    Optional(
      Schema.Struct({
        steps: field(
          Optional(
            Schema.Struct({
              total: field(Optional(Schema.Int), "Number of checklist steps."),
              overdue: field(Optional(Schema.Int), "Steps past their due date and not completed."),
              completed: field(Optional(Schema.Int), "Completed steps."),
              in_review: field(Optional(Schema.Int), "Steps waiting for a review."),
              in_progress: field(Optional(Schema.Int), "Steps started but not completed."),
              not_started: field(Optional(Schema.Int), "Steps not started yet."),
            }),
          ),
          "Onboarding checklist step counts per state.",
        ),
        status: field(Optional(Schema.String), "Current status of the onboarding."),
        sub_status: field(
          Optional(Schema.String),
          "Finer state within the status, when there is one.",
        ),
        waiting_on: field(Optional(Schema.String), "Party whose action the onboarding waits on."),
        reference_date: field(
          Optional(Schema.String),
          "Reference date determining the onboarding status.",
        ),
        lifecycle_status: field(
          Optional(Schema.String),
          "Lifecycle status of this contract, the same value the People list shows for it.",
        ),
        people_list_status: field(Optional(Schema.String), "Status of the people list."),
        subject_to_overdue: field(
          Optional(Schema.Boolean),
          "Whether the onboarding is subject to overdue.",
        ),
        onboarding_due_date: field(Optional(Schema.String), "Due date for onboarding."),
        reference_date_type: field(
          Optional(Schema.String),
          "Type of the reference date (e.g., EFFECTIVE_DATE).",
        ),
        reference_date_timezone: field(Optional(Schema.String), "Timezone of the reference date."),
        is_action_required_from_client: field(
          Optional(Schema.Boolean),
          "True when an EOR worker has an open client task: the employee agreement waits for the client review, a deposit invoice is pending, or health and safety documents wait for the client.",
        ),
      }),
    ),
    "Progress state of the onboarding.",
  ),
  contracts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          entity: field(
            Optional(
              Schema.Struct({
                id: field(Optional(Schema.String), "ID of the legal entity."),
                name: field(Optional(Schema.String), "Name of the legal entity."),
              }),
            ),
            "Legal entity the contract sits under.",
          ),
          status: field(
            Optional(Schema.String),
            "Current status of the onboarding on this contract.",
          ),
          is_main: field(
            Optional(Schema.Boolean),
            "Whether this is the main contract of the worker: the most urgent status, then a new contract before a person without a contract, then the latest start date, then the latest created contract.",
          ),
          is_pwac: field(
            Optional(Schema.Boolean),
            "Whether the contract is the placeholder contract of a person without a contract.",
          ),
          job_title: field(Optional(Schema.String), "Job title on the contract."),
          start_date: field(Optional(Schema.String), "Start date of the contract."),
          tracker_id: field(
            Optional(Schema.String),
            "Tracker identifier that loads this contract.",
          ),
          worker_type: field(
            Optional(Schema.String),
            "Worker type of the contract, as the hiring_types filter takes it: `contractor`, `direct_employee`, `hris_direct_employee`, `hris_direct_contractor`, `eor`, `peo`, `person_without_contract`.",
          ),
          contract_oid: field(Optional(Schema.String), "ID of the contract."),
          lifecycle_status: field(
            Optional(Schema.String),
            "Lifecycle status of this contract, the same value the People list shows for it.",
          ),
          is_attention_needed: field(
            Optional(Schema.Boolean),
            "Whether the onboarding on this contract is overdue or at risk.",
          ),
        }),
      ),
    ),
    "Every contract of the worker the caller can see, the main one first, so each row of the worker lists the same contracts.",
  ),
  unique_id: field(Schema.String, "Unique identifier for the tracker."),
  start_date: field(Optional(Schema.String), "Start date of the contract."),
  hiring_type: field(Optional(Schema.String), "Type of hiring (e.g., contractor)."),
  hris_profile: field(
    Optional(
      Schema.Struct({
        oid: field(Optional(Schema.String), "ID of the HRIS profile."),
        work_email: field(Optional(Schema.String), "Work email of the employee."),
      }),
    ),
    "Profile associated with the onboarding.",
  ),
  app_experience: field(
    Optional(
      Schema.Struct({
        experience_type: field(
          Optional(Schema.String),
          "App experience the employee is given, when there is a specific one.",
        ),
        is_minimal_requirements: field(
          Optional(Schema.Boolean),
          "Whether the employee meets minimal requirements.",
        ),
      }),
    ),
    "App experience of the employee.",
  ),
  invitation_sent: field(
    Optional(Schema.Boolean),
    "Only for a Global Payroll direct employee, when the organization sends app invitations.",
  ),
  can_send_invitation: field(
    Optional(Schema.Boolean),
    "Only for a Global Payroll direct employee, when the organization sends app invitations.",
  ),
};

export const OnboardingSchema = Schema.Struct({ ...OnboardingFields, readAt })
  .annotate({ description: "Onboarding progress of workers who are joining." })
  .pipe(Iceberg.identifier("unique_id"));

export const OffboardingFields = {
  name: field(Optional(Schema.String), "Name of the individual associated with the offboarding."),
  contract: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "Contract ID associated with the individual."),
      }),
    ),
    "Contract.",
  ),
  progress: field(
    Optional(
      Schema.Struct({
        status: field(
          Optional(Schema.String),
          "Current status of the offboarding process (e.g., OFFBOARDING_IN_PROGRESS).",
        ),
        reference_date: field(
          Optional(Schema.String),
          "Reference date for the offboarding status (e.g., the termination date).",
        ),
        reference_date_type: field(
          Optional(Schema.String),
          "Type of reference date (e.g., END_DATE).",
        ),
        reference_date_timezone: field(Optional(Schema.String), "Timezone of the reference date."),
      }),
    ),
    "Progress.",
  ),
  unique_id: field(
    Schema.String,
    "Base64url-encoded JSON token identifying this offboarding tracker.",
  ),
  hiring_type: field(Optional(Schema.String), "Hiring type for the individual (e.g., contractor)."),
  hris_profile: field(
    Optional(
      Schema.Struct({
        oid: field(Optional(Schema.String), "Object ID for the HRIS profile of the individual."),
      }),
    ),
    "Hris profile.",
  ),
  app_experience: field(
    Optional(
      Schema.Struct({
        is_minimal_requirements: field(
          Optional(Schema.Boolean),
          "Whether the individual meets the minimal experience requirements for the role.",
        ),
      }),
    ),
    "App experience.",
  ),
  termination_id: field(
    Optional(Schema.String),
    "Termination ID if the individual has been terminated.",
  ),
  offboarding_type: field(
    Optional(Schema.String),
    "Type of offboarding: `TERMINATION`, `RESIGNATION`, `ENDING_CONTRACT`.",
  ),
};

export const OffboardingSchema = Schema.Struct({ ...OffboardingFields, readAt })
  .annotate({ description: "Offboarding progress of workers who are leaving." })
  .pipe(Iceberg.identifier("unique_id"));
