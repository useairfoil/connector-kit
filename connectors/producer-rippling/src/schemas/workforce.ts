import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { Address, Base, field, Json, key, Money, Num, Optional, readAt, Timestamp } from "./shared";

export const JobAssignmentFields = {
  ...Base,
  job_code_id: field(Optional(Schema.String), "Identifier of job that is assigned to worker"),
  worker_id: field(Optional(Schema.String), "Identifier of worker to whom job is assigned."),
  base_pay_rate: field(Optional(Num), "Base compensation rate of worker"),
  job_pay_rate: field(
    Optional(Num),
    "Pay rate for this worker on this job. Can differ from the job's rate.",
  ),
  job_pay_rate_exceptions_id: field(
    Optional(Schema.Array(Schema.String)),
    "Identifier of pay rate exceptions applicable for the worker based on certain exception dimension values.",
  ),
};

export const JobAssignmentSchema = Schema.Struct({ ...JobAssignmentFields, readAt })
  .annotate({ description: "Job codes assigned to workers." })
  .pipe(Iceberg.identifier("id"));

export const ScheduledJobAssignmentFields = {
  ...Base,
  change_type: field(Optional(Schema.String), "Type of scheduled change: ASSIGN or UNASSIGN."),
  changed_by_id: field(
    Optional(Schema.String),
    "The ID of the role that created this scheduled change.",
  ),
  effective_from: field(
    Optional(Schema.String),
    "When the scheduled change will be applied (ISO 8601).",
  ),
  job_code_id: field(Optional(Schema.String), "The ID of the job code."),
  job_code_name: field(Optional(Schema.String), "Display name of the job code."),
  job_dimension_id: field(Optional(Schema.String), "The ID of the job dimension."),
  job_dimension_name: field(Optional(Schema.String), "Display name of the job dimension."),
  pay_rate: field(Optional(Num), "New pay rate value, if the change includes a pay rate."),
  reason: field(Optional(Schema.String), "Reason provided when the scheduled change was created."),
  worker_id: field(
    Optional(Schema.String),
    "The ID of the worker (role) the scheduled changes target.",
  ),
};

export const ScheduledJobAssignmentSchema = Schema.Struct({
  ...ScheduledJobAssignmentFields,
  readAt,
})
  .annotate({ description: "Job assignment changes that take effect later." })
  .pipe(Iceberg.identifier("id"));

export const WorkerTimeSplitFields = {
  ...Base,
  worker_id: field(
    Optional(Schema.String),
    "Identifier of the worker whose time split configuration this represents.",
  ),
  is_enabled: field(
    Optional(Schema.Boolean),
    "Whether hard-coded time splits are active for this worker.",
  ),
  job_codes_id: field(
    Optional(Schema.Array(Schema.String)),
    "IDs of all unique job codes referenced across all split rows.",
  ),
  splits: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          job_code_ids: field(
            Optional(Schema.Array(Schema.String)),
            "IDs of canonical /job-codes/ resources in this split row.",
          ),
          split_percentage: field(
            Optional(Schema.String),
            "Percent of time, as decimal text. Rows add up to 100.",
          ),
        }),
      ),
    ),
    "The split rows defining time allocation percentages across job codes. Empty when is_enabled is false.",
  ),
};

export const WorkerTimeSplitSchema = Schema.Struct({ ...WorkerTimeSplitFields, readAt })
  .annotate({ description: "How a worker's time is split across job codes." })
  .pipe(Iceberg.identifier("id"));

export const WorkerFields = {
  ...Base,
  business_partners_id: field(
    Optional(Schema.Array(Schema.String)),
    "IDs of the worker's business partners.",
  ),
  citizenship: field(Optional(Schema.String), "The countries that the worker has citizenship in."),
  compensation_grade: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "The compensation grade's unique identifier."),
        label: field(Optional(Schema.String), "The compensation grade's label."),
      }),
    ),
    "The compensation grade assigned to the worker, if any.",
  ),
  compensation_id: field(Optional(Schema.String), "The compensation package for the worker."),
  country: field(Optional(Schema.String), "The worker's country."),
  custom_fields: field(
    Schema.optionalKey(Json),
    "Custom field values as JSON. Null when the token can't read custom fields.",
  ),
  date_of_birth: field(Optional(Schema.String), "The worker's date of birth."),
  department_id: field(Optional(Schema.String), "The worker's assigned department."),
  employment_type_id: field(Optional(Schema.String), "The worker's employment type."),
  end_date: field(Optional(Schema.String), "The end date of the worker."),
  ethnicity: field(
    Optional(Schema.String),
    "The identified ethnicity of the worker, if specified.",
  ),
  gender: field(Optional(Schema.String), "The gender of the worker, if specified."),
  is_manager: field(Optional(Schema.Boolean), "Whether the worker is a manager"),
  job_function_id: field(Optional(Schema.String), "ID of the worker's job function."),
  legal_entity_id: field(Optional(Schema.String), "The worker's associated legal entity."),
  level_id: field(Optional(Schema.String), "The level of the worker."),
  location: field(
    Optional(
      Schema.Struct({
        type: field(Optional(Schema.String), "The type of location."),
        work_location_id: field(
          Optional(Schema.String),
          "The work location, if the worker isn't remote.",
        ),
      }),
    ),
    "The location that the worker is mapped to for tax purposes. In the case that a worker is remote, the location's type is remote.",
  ),
  manager_id: field(Optional(Schema.String), "The worker's manager."),
  number: field(Optional(Num), "The worker's number within the organization."),
  original_start_date: field(
    Optional(Schema.String),
    "The worker's earliest start date across their employment history, excluding INIT roles.",
  ),
  overtime_exemption: field(Optional(Schema.String), "The worker's overtime exemption status."),
  pay_schedule_id: field(
    Optional(Schema.String),
    "The ID of the pay schedule currently associated with the worker.",
  ),
  personal_email: field(Optional(Schema.String), "The worker's associated personal email address."),
  race: field(Optional(Schema.String), "The identified race of the worker, if specified."),
  start_date: field(Optional(Schema.String), "The start date of the worker."),
  status: field(Optional(Schema.String), "The worker's status within the organization."),
  teams_id: field(Optional(Schema.Array(Schema.String)), "The worker's assigned teams."),
  termination_details: field(
    Optional(
      Schema.Struct({
        reason: field(
          Optional(Schema.String),
          "This is a description that will be custom to each Rippling company.",
        ),
        type: field(
          Optional(Schema.String),
          "The termination type indicates whether the termination was voluntary or involuntary.",
        ),
      }),
    ),
    "The details of the worker's termination, if applicable.",
  ),
  title: field(Optional(Schema.String), "The worker's title."),
  title_effective_date: field(Optional(Schema.String), "Title effective date"),
  user_id: field(Optional(Schema.String), "The worker's associated user."),
  work_email: field(Optional(Schema.String), "The worker's associated work email address."),
  work_schedule: field(
    Schema.optionalKey(Json),
    "The worker's scheduled working hours for each day of the week.",
  ),
};

export const WorkerSchema = Schema.Struct(WorkerFields)
  .annotate({ description: "Workers: each person's employment at the company." })
  .pipe(Iceberg.identifier("id"));

export const UserFields = {
  ...Base,
  active: field(Optional(Schema.Boolean), "Whether the user can sign in. False after offboarding."),
  addresses: field(Optional(Schema.Array(Address)), "The user's addresses."),
  display_name: field(Optional(Schema.String), "Display name."),
  emails: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          display: field(Optional(Schema.String), "The display value of the email address."),
          type: field(Optional(Schema.String), "The classification of the email."),
          value: field(Optional(Schema.String), "A valid email address."),
        }),
      ),
    ),
    "The user's email addresses.",
  ),
  locale: field(Optional(Schema.String), "Locale, such as `en-US`."),
  name: field(
    Optional(
      Schema.Struct({
        family_name: field(
          Optional(Schema.String),
          "The legal family name of the user, or last name in most Western languages.",
        ),
        formatted: field(Optional(Schema.String), "The user's full name."),
        given_name: field(
          Optional(Schema.String),
          "The given legal name of the user, or first name in most Western languages.",
        ),
        middle_name: field(Optional(Schema.String), "The middle name(s) of the user."),
        preferred_family_name: field(
          Optional(Schema.String),
          "The preferred family name, or last name in most Western languages, by the user.",
        ),
        preferred_given_name: field(
          Optional(Schema.String),
          "The preferred given name, or first name in most Western languages, by the user.",
        ),
      }),
    ),
    "The user's name.",
  ),
  number: field(Optional(Schema.String), "The permanent profile number of the user."),
  phone_numbers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          display: field(Optional(Schema.String), "The display value of the phone number."),
          type: field(
            Optional(Schema.String),
            "The classification of the phone number, pursuant to SCIM RFC 7643 4.1.2.",
          ),
          value: field(
            Optional(Schema.String),
            "The canonical global phone number pursuant to RFC3966.",
          ),
        }),
      ),
    ),
    "The user's phone numbers.",
  ),
  photos: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          type: field(Optional(Schema.String), "The classification of the photo."),
          value: field(Optional(Schema.String), "The URL of the photo."),
        }),
      ),
    ),
    "The user's photos.",
  ),
  preferred_language: field(Optional(Schema.String), "Preferred language, such as `en`."),
  timezone: field(
    Optional(Schema.String),
    "The User's current time zone in IANA database Olson format",
  ),
  username: field(Optional(Schema.String), "Sign-in name. Unique across Rippling."),
};

export const UserSchema = Schema.Struct(UserFields)
  .annotate({ description: "Users: the people who can sign in to Rippling." })
  .pipe(Iceberg.identifier("id"));

export const CompensationFields = {
  ...Base,
  annual_compensation: field(
    Optional(Money),
    "The worker's annual compensation. This calculation assumes 40-hour work weeks for workers with an hourly wage.",
  ),
  annual_salary_equivalent: field(
    Optional(Money),
    "Yearly salary used for insurance. Same as `annual_compensation`, except for unpaid owners.",
  ),
  bonus_schedule: field(Optional(Schema.String), "The worker's bonus schedule."),
  hourly_wage: field(
    Optional(Money),
    "The worker's hourly wage. This calculation assumes 40-hour work weeks for workers with fixed compensation.",
  ),
  monthly_compensation: field(
    Optional(Money),
    "The worker's monthly compensation. This calculation assumes 40-hour work weeks for workers with an hourly wage.",
  ),
  on_target_commission: field(Optional(Money), "The worker's on-target commission."),
  payment_terms: field(Optional(Schema.String), "The payment terms for an worker's compensation."),
  payment_type: field(Optional(Schema.String), "The payment type for an worker's compensation."),
  relocation_reimbursement: field(Optional(Money), "The worker's relocation reimbursement."),
  salary_effective_date: field(Optional(Schema.String), "Salary effective date"),
  signing_bonus: field(Optional(Money), "The worker's signing bonus."),
  target_annual_bonus: field(Optional(Money), "The worker's target annual bonus amount."),
  target_annual_bonus_percent: field(
    Optional(Num),
    "The worker's target annual bonus as a percent of annual compensation.",
  ),
  weekly_compensation: field(
    Optional(Money),
    "The worker's weekly compensation. This calculation assumes 40-hour work weeks for workers with an hourly wage.",
  ),
  worker_id: field(Optional(Schema.String), "The worker's ID."),
};

export const CompensationSchema = Schema.Struct(CompensationFields)
  .annotate({ description: "Each worker's pay." })
  .pipe(Iceberg.identifier("id"));

export const CompensationBandsDetailFields = {
  ...Base,
  internal_job_code: field(Optional(Schema.String), "Internal job code"),
  worker_id: field(Optional(Schema.String), "ID of the worker associated with compensation bands"),
};

export const CompensationBandsDetailSchema = Schema.Struct(CompensationBandsDetailFields)
  .annotate({ description: "Each worker's internal job code for pay bands." })
  .pipe(Iceberg.identifier("id"));

/** Rows of the change logs of job assignments, job codes and pay rate exceptions. */
const ChangeLogFields = {
  id: field(Schema.String, "Change ID."),
  created_at: field(Timestamp, "Time the change was requested."),
  updated_at: field(Timestamp, "Time the change was applied."),
  changed_by_worker_id: field(Optional(Schema.String), "Worker who made the change."),
  effective_from_date: field(Optional(Schema.String), "Date the change takes effect."),
  reason: field(Optional(Schema.String), "Reason given for the change."),
  attribute_changes: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          attribute_name: field(Optional(Schema.String), "Name of the changed attribute."),
          old_attribute_value: field(Schema.optionalKey(Json), "Value before the change, as JSON."),
          new_attribute_value: field(Schema.optionalKey(Json), "Value after the change, as JSON."),
        }),
      ),
    ),
    "Attributes the change modified.",
  ),
};

export const ChangeLogApiSchema = Schema.Struct(ChangeLogFields);

export const JobAssignmentChangeLogSchema = Schema.Struct({
  ...ChangeLogFields,
  job_assignment_id: field(Schema.String, "Job assignment that changed."),
  key,
  readAt,
})
  .annotate({ description: "Change history of each job assignment." })
  .pipe(Iceberg.identifier("key"));

export const JobCodeChangeLogSchema = Schema.Struct({
  ...ChangeLogFields,
  job_code_id: field(Schema.String, "Job code that changed."),
  key,
  readAt,
})
  .annotate({ description: "Change history of each job code." })
  .pipe(Iceberg.identifier("key"));

export const JobPayRateExceptionChangeLogSchema = Schema.Struct({
  ...ChangeLogFields,
  job_pay_rate_exception_id: field(Schema.String, "Pay rate exception that changed."),
  key,
  readAt,
})
  .annotate({ description: "Change history of each job pay rate exception." })
  .pipe(Iceberg.identifier("key"));
