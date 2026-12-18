import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, readAt, StringId, Timestamp } from "./shared";

export const ContractDetailsFields = {
  id: field(Schema.String, "ID."),
  type: field(Schema.String, "Type of a contract."),
  quote: field(
    Optional(
      Schema.Struct({
        benefits: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                fee: field(Optional(Schema.Finite), "Fee in local currency."),
                name: field(Optional(Schema.String), "Benefit's name."),
                plan: field(Optional(Schema.String), "Benefit's plan."),
                price: field(Optional(Schema.Finite), "Price in local currency."),
                fee_usd: field(Optional(Schema.Finite), "Fee in USD."),
                currency: field(Optional(Schema.String), "Currency code."),
                price_usd: field(Optional(Schema.Finite), "Price in USD."),
              }),
            ),
          ),
          "Array of benefits.",
        ),
        currency: field(Optional(Schema.String), "Currency used for the quote."),
      }),
    ),
    "EOR quote approved by Deel.",
  ),
  title: field(Schema.String, "Title of the contract."),
  client: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        team: field(
          Schema.Struct({
            id: field(Schema.optionalKey(Json), "ID."),
            name: field(Schema.String, "Name of a team."),
          }),
          "Team information for the client organization.",
        ),
        email: field(Optional(Schema.String), "User's email address."),
        full_name: field(Optional(Schema.String), "Full name of the client."),
        legal_entity: field(
          Optional(
            Schema.Struct({
              id: field(Optional(Schema.String), "ID."),
              name: field(Optional(Schema.String), "Name of a team."),
              type: field(Optional(Schema.String), "Type of the legal entity."),
              email: field(Optional(Schema.String), "Email address of the legal entity."),
              subtype: field(Optional(Schema.String), "Sub-type of the legal entity."),
              vat_number: field(Optional(Schema.String), "VAT number of the legal entity."),
              registration_number: field(
                Optional(Schema.String),
                "Registration number of the legal entity.",
              ),
            }),
          ),
          "Legal entity details of the client.",
        ),
      }),
    ),
    "Client details associated with the contract.",
  ),
  status: field(Schema.String, "Status of a contract in Deel workflow."),
  worker: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        email: field(Optional(Schema.String), "User's email address."),
        country: field(Optional(Schema.String), "Country of the worker."),
        full_name: field(Optional(Schema.String), "Full name of the client."),
        last_name: field(Optional(Schema.String), "Last name of the worker."),
        first_name: field(Optional(Schema.String), "First name of the worker."),
        nationality: field(Optional(Schema.String), "Nationality of the worker."),
        date_of_birth: field(Optional(Schema.String), "Date of birth."),
        expected_email: field(
          Optional(Schema.String),
          "Expected email address of the worker (e.g., invitation target email).",
        ),
        alternate_email: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                email: field(Optional(Schema.String), "Email address of the worker."),
                isVerified: field(
                  Optional(Schema.Boolean),
                  "Whether this alternate email address has been verified.",
                ),
              }),
            ),
          ),
          "List of alternate email addresses.",
        ),
      }),
    ),
    "Worker details associated with the contract.",
  ),
  division: field(
    Optional(Schema.String),
    "Division the worker belongs to, from the active job information of a Global Payroll contract.",
  ),
  location: field(Optional(Schema.String), "Location name associated with the contract."),
  job_title: field(Optional(Schema.String), "Job title associated with the contract."),
  seniority: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.Finite), "ID."),
        name: field(Optional(Schema.String), "Name of the seniority level."),
        level: field(Optional(Schema.Finite), "Number of the seniority level."),
      }),
    ),
    "Seniority: the level of expertise in the job.",
  ),
  created_at: field(Timestamp, "Date and time when the contract was created."),
  signatures: field(
    Schema.Struct({
      signed_at: field(Optional(Timestamp), "Date and time when the contract was signed."),
      client_signature: field(
        Optional(Schema.String),
        "Client representative signature (typically a name).",
      ),
      client_signed_at: field(
        Optional(Timestamp),
        "Date and time when the client signed the contract.",
      ),
      worker_signature: field(Optional(Schema.String), "Worker signature (typically a name)."),
      worker_signed_at: field(
        Optional(Timestamp),
        "Date and time when the worker signed the contract.",
      ),
    }),
    "Signature information for the contract parties.",
  ),
  start_date: field(Timestamp, "Date and time when the contract starts."),
  updated_at: field(Timestamp, "Date and time when the contract was updated."),
  external_id: field(Optional(Schema.String), "External identifier of the contract."),
  invitations: field(
    Schema.Struct({
      client_email: field(Optional(Schema.String), "User's email address."),
      worker_email: field(Optional(Schema.String), "User's email address."),
    }),
    "Invitation email addresses for signing the contract.",
  ),
  is_archived: field(
    Schema.NullOr(Schema.Boolean),
    "Flag to indicate if the contract is archived.",
  ),
  who_reports: field(Optional(Schema.String), "Who reports the hours."),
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
  product_area: field(Optional(Schema.Finite), "Product area code associated with the contract."),
  custom_fields: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          name: field(Optional(Schema.String), "Custom field property name."),
          value: field(Optional(Schema.String), "Custom field property value."),
        }),
      ),
    ),
    "List of custom fields attached to the contract.",
  ),
  notice_period: field(Optional(Schema.Finite), "Notice period in days."),
  scope_of_work: field(Optional(Schema.String), "Scope of work of the contract."),
  work_schedule: field(
    Optional(
      Schema.Struct({
        days: field(
          Schema.Array(
            Schema.Struct({
              day: field(
                Schema.String,
                "Day of the week: `MONDAY`, `TUESDAY`, `WEDNESDAY`, `THURSDAY`, `FRIDAY`, `SATURDAY`, `SUNDAY`.",
              ),
              end: field(
                Schema.NullOr(Schema.String),
                "End time for the work day (HH:MM:SS format).",
              ),
              start: field(Schema.String, "Start time for the work day (HH:MM:SS format)."),
              work_hours: field(Schema.String, "Number of working hours for this day."),
            }),
          ),
          "Working days and hours configuration.",
        ),
        name: field(Schema.String, "Unique identifier or name for the work schedule."),
        country: field(
          Schema.String,
          "Country code where this work schedule applies (ISO 3166-1 alpha-2).",
        ),
        worker_types: field(
          Schema.Array(Schema.String),
          "List of worker types that can use this schedule.",
        ),
        effective_from: field(
          Schema.String,
          "Date and time when the contract's work schedule became effective.",
        ),
        employment_type: field(Optional(Schema.String), "Type of employment arrangement."),
        work_schedule_type: field(Schema.String, "Work schedule type."),
        work_hours_per_week: field(Schema.Int, "Total number of working hours per week."),
      }),
    ),
    "Defines a work schedule including working days, hours, and employment details.",
  ),
  fte_percentage: field(Optional(Schema.Finite), "Full time percentage."),
  special_clause: field(Schema.NullOr(Schema.String), "Special clause of the contract."),
  employment_type: field(Optional(Schema.String), "Type of employment."),
  termination_date: field(Schema.NullOr(Schema.String), "Date and time when the contract ends."),
  contract_template: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID of the contract template."),
        title: field(Optional(Schema.String), "Title of a contract template."),
      }),
    ),
    "Contract template details.",
  ),
  work_statement_id: field(Optional(Schema.String), "ID of the associated work statement."),
  employment_details: field(
    Optional(
      Schema.Struct({
        type: field(Optional(Schema.String), "Type of employment."),
        days_per_week: field(Optional(Schema.Finite), "Number of days per week."),
        hours_per_day: field(Optional(Schema.Finite), "Number of hours per day."),
        probation_period: field(Optional(Schema.Finite), "Probation period in days."),
        non_compete_clause: field(
          Optional(Schema.Boolean),
          "Non-compete clause state on the active EOR SOW.",
        ),
        paid_vacation_days: field(Optional(Schema.Finite), "Number of paid vacation days."),
        non_solicitation_clause: field(
          Optional(Schema.Boolean),
          "Non-solicitation clause state on the active EOR SOW.",
        ),
      }),
    ),
    "Employment-related details for the contract.",
  ),
  compensation_details: field(
    Optional(
      Schema.Struct({
        scale: field(Optional(Schema.String), "Scale of the payment."),
        amount: field(Optional(Schema.String), "Amount to be paid."),
        cycle_end: field(Optional(Schema.Finite), "Day of the cycle end."),
        frequency: field(Optional(Schema.String), "Scale of the invoice cycle."),
        currency_code: field(Optional(Schema.String), "Currency code."),
        first_payment: field(Optional(Schema.String), "First payment amount."),
        cycle_end_type: field(Optional(Schema.String), "Cycle end type."),
        first_payment_date: field(Optional(Schema.String), "First payment date."),
        gross_annual_salary: field(Optional(Schema.String), "Gross annual salary."),
        gross_signing_bonus: field(Optional(Schema.String), "Gross signing bonus."),
        gross_variable_bonus: field(Optional(Schema.String), "Gross variable bonus."),
      }),
    ),
    "Compensation and payment configuration for the contract.",
  ),
  platform_payment_type: field(
    Optional(Schema.String),
    "Whether the contract is paid through Deel (`STANDARD`) or outside Deel (`OFF_PLATFORM`).",
  ),
};

export const ContractDetailsSchema = Schema.Struct({
  ...ContractDetailsFields,
  readAt,
})
  .annotate({
    description:
      "Full contract records, read one by one each day, with compensation and job details.",
  })
  .pipe(Iceberg.identifier("id"));

export const ContractAmendmentFields = {
  contract_id: field(Schema.String, "Contract in `contracts`."),
  id: field(Schema.String, "ID."),
  rate: field(Optional(Schema.Finite), "Base compensation rate for the amendment."),
  scale: field(Optional(Schema.String), "Payment scale for the base compensation."),
  status: field(
    Schema.String,
    "Status of the Global Payroll amendment: `waiting_for_approval`, `waiting_client_sign`, `waiting_worker_sign`, `signed`, `completed`, `obsolete`.",
  ),
  created_at: field(Timestamp, "Time the amendment was created."),
  updated_at: field(Timestamp, "Time the amendment was last updated."),
  sign_status: field(
    Schema.NullOr(Schema.String),
    "Sign status is not tracked for Global Payroll amendments; always null.",
  ),
  contract_name: field(Optional(Schema.String), "Name of the associated contract."),
  contract_type: field(Optional(Schema.String), "Type of the associated IC contract."),
  currency_code: field(Optional(Schema.String), "Currency code for the base compensation."),
  effective_date: field(
    Optional(Schema.String),
    "Short date in format ISO-8601 (YYYY-MM-DD) when the amendment takes effect.",
  ),
  base_compensation_type: field(
    Optional(Schema.String),
    "Type of base compensation for the amendment.",
  ),
};

export const ContractAmendmentSchema = Schema.Struct({
  ...ContractAmendmentFields,
  readAt,
})
  .annotate({
    description: "Changes to contractor and Global Payroll contracts, such as a new rate.",
  })
  .pipe(Iceberg.identifier("id"));

export const EorContractAmendmentFields = {
  contract_id: field(Schema.String, "Contract in `contracts`."),
  id: field(Schema.String, "Id of amendment."),
  type: field(Optional(Schema.String), "Type of amendment."),
  items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "Id of amendment item."),
          item: field(Optional(Schema.String), "Amendment item."),
          type: field(Optional(Schema.String), "Type of amendment."),
          new_value: field(Optional(Schema.String), "New valid value after the attempted change."),
          data_point: field(Optional(Schema.String), "Field that is selected for amendment."),
          previous_value: field(
            Optional(Schema.String),
            "Previous valid value before the attempted change.",
          ),
        }),
      ),
    ),
    "Items of amendment.",
  ),
  scope: field(Optional(Schema.String), "Scope of the amendment."),
  salary: field(Optional(Schema.String), "Salary for the amendment."),
  source: field(Optional(Schema.String), "Source of amendment flow creation."),
  currency: field(Optional(Schema.String), "Contract currency."),
  end_date: field(Optional(Timestamp), "End date of the employment."),
  holidays: field(Optional(Schema.Int), "Number of holidays."),
  job_code: field(Optional(Schema.String), "Job code associated with the job title."),
  job_title: field(Optional(Schema.String), "Job title associated with the amendment."),
  created_at: field(Optional(Timestamp), "Creation date of the amendment."),
  net_salary: field(Optional(Schema.String), "Net salary for the amendment."),
  start_date: field(Optional(Timestamp), "Start date of the employment."),
  updated_at: field(Optional(Timestamp), "Date when amendment is updated."),
  description: field(Optional(Schema.String), "Free-text description of the amendment."),
  hourly_rate: field(Optional(Schema.String), "Hourly rate of the amendment."),
  custom_items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          type: field(Schema.String, "Type/context of the custom amendment item."),
          status: field(
            Schema.String,
            "Current status of the custom amendment item: `REJECTED`, `APPROVED`, `PENDING_REVIEW`, `PENDING_LEGAL`.",
          ),
          description: field(
            Optional(Schema.String),
            "Detailed description of the custom amendment item.",
          ),
          rejection_reason: field(
            Optional(Schema.String),
            "Reason for rejection if the item was rejected.",
          ),
        }),
      ),
    ),
    "Custom amendment items associated with the amendment flow.",
  ),
  job_category: field(Optional(Schema.String), "Job category associated with the job title."),
  requested_by: field(
    Optional(Schema.String),
    "Profile name of the user who requested the change.",
  ),
  seniority_id: field(Optional(Schema.String), "New seniority level identifier."),
  document_type: field(Optional(Schema.String), "Amendment document type."),
  legal_context: field(
    Optional(
      Schema.Struct({
        status: field(
          Optional(Schema.String),
          "Current status of the legal review process: `REQUEST_LEGAL_REVIEW`, `WAITING_FOR_ANOTHER_TEAM`, `WAITING_FOR_HRX_ACTION`, `DECLINED`, `SOLVED`, `SOLVE_LEGAL`, `LEGAL_JIRA_REOPENED`.",
        ),
        details: field(Optional(Schema.String), "Details regarding the legal request."),
        jira_ticket: field(
          Optional(Schema.String),
          "Jira ticket identifier linked to the legal context.",
        ),
        jira_web_url: field(Optional(Schema.String), "Link to the Jira ticket for tracking."),
        requested_at: field(Optional(Timestamp), "Time legal review was requested."),
      }),
    ),
    "Additional details needed for legal input.",
  ),
  time_off_type: field(
    Optional(Schema.String),
    "Type of time off: `STANDARD`, `SPECIFIC`, `PRORATED`.",
  ),
  void_deadline: field(Optional(Timestamp), "Deadline this SOW to be voided."),
  effective_date: field(Optional(Timestamp), "Effective date of the amendment."),
  seniority_date: field(
    Optional(Timestamp),
    "Seniority date represents the employee’s original start date with a previous employer.",
  ),
  employment_type: field(Optional(Schema.String), "Type of employment: `FULL_TIME`, `PART_TIME`."),
  sick_leave_days: field(Optional(Schema.Int), "Number of sick leave days."),
  employment_state: field(Optional(Schema.String), "State of employment."),
  probation_period: field(Optional(Schema.Int), "Duration of the probation period."),
  work_schedule_id: field(Optional(Schema.String), "Work schedule id."),
  fixed_adjustments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(
            Schema.String,
            "System-generated unique identifier for the fixed adjustment record in an amendment request.",
          ),
          value: field(Schema.String, "Value of the fixed adjustment."),
          status: field(
            Schema.String,
            "Current status of the fixed adjustment: `WAITING_FOR_SIGNING`, `ACTIVE`, `OUTDATED`, `CANCELLED`.",
          ),
          created_at: field(Timestamp, "Time the fixed adjustment was created."),
          is_amended: field(
            Schema.Boolean,
            "Whether this fixed adjustment was amended from a previous one.",
          ),
          is_deleted: field(
            Optional(Schema.Boolean),
            "True if the fixed adjustment was deleted as part of the amendment; otherwise false.",
          ),
          updated_at: field(Timestamp, "Time the fixed adjustment was last updated."),
          description: field(Schema.String, "Description of the fixed adjustment."),
          is_recurring: field(Schema.Boolean, "Whether the fixed adjustment is recurring."),
          is_country_specific: field(
            Schema.Boolean,
            "Whether this fixed adjustment applies only to a specific country.",
          ),
          parent_fixed_adjustment_id: field(
            Optional(Schema.String),
            "Reference to the parent fixed adjustment, if applicable.",
          ),
        }),
      ),
    ),
    "List of fixed adjustments associated with the amendment request.",
  ),
  rejection_context: field(
    Optional(
      Schema.Struct({
        rejected_at: field(Optional(Timestamp), "Timestamp of when the rejection occurred."),
        rejection_reason: field(
          Optional(Schema.String),
          "Reason provided when the amendment was rejected.",
        ),
      }),
    ),
    "Additional details containing rejection reason.",
  ),
  amendment_statuses: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(
            Optional(Schema.String),
            "Logical, system-oriented identifier of the amendment status.",
          ),
          friendly_name: field(Optional(Schema.String), "Friendly name of amendment status."),
          amendment_flow_status: field(
            Optional(
              Schema.Struct({
                created_at: field(Optional(Timestamp), "Creation date."),
              }),
            ),
            "Metadata about the amendment status, including when it was created.",
          ),
        }),
      ),
    ),
    "List of amendment statuses representing the history and progression of an amendment.",
  ),
  notice_period_type: field(Optional(Schema.String), "Type of notice period."),
  void_deadline_type: field(Optional(Schema.String), "Type of void deadline."),
  work_hours_per_week: field(Optional(Schema.String), "Number of work hours per week."),
  employee_nationality: field(Optional(Schema.String), "Nationality of the employee."),
  is_hrx_action_needed: field(Optional(Schema.Boolean), "Is HRX action needed."),
  variable_compensation: field(
    Optional(
      Schema.Struct({
        id: field(
          Schema.String,
          "Unique ID assigned by the system to this variable compensation record.",
        ),
        type: field(Schema.String, "Way the compensation is calculated: `FIXED`, `PERCENTAGE`."),
        title: field(Schema.String, "Title or name of the variable compensation."),
        amount: field(Schema.String, "Value of the compensation."),
        timeline: field(
          Schema.String,
          "How often the compensation is paid — for example monthly, quarterly, annually, or twice a year: `MONTHLY`, `QUARTERLY`, `ANNUALLY`, `BIANNUALLY`.",
        ),
        parent_id: field(
          Schema.NullOr(Schema.String),
          "Reference to the parent variable compensation, if applicable.",
        ),
        created_at: field(Timestamp, "Time this record was first created in the system."),
        is_amended: field(
          Optional(Schema.Boolean),
          "Shows whether this compensation has been changed as part of an amendment.",
        ),
        is_deleted: field(
          Optional(Schema.Boolean),
          "Shows whether this compensation has been deleted.",
        ),
        updated_at: field(Timestamp, "Time this record was last updated."),
        effective_date: field(Timestamp, "Date when this compensation starts being valid."),
        incentive_plan: field(
          Optional(
            Schema.Struct({
              details: field(
                Optional(Schema.String),
                "Extra details about the incentive plan, if any.",
              ),
              employee_signature: field(
                Optional(Schema.String),
                "Employee’s signature for the incentive plan, if collected.",
              ),
              employee_signed_at: field(
                Optional(Timestamp),
                "Time the employee signed the incentive plan.",
              ),
            }),
          ),
          "Details of the incentive plan linked to this compensation, if any.",
        ),
      }),
    ),
    "Represents a variable compensation record (such as a bonus, commission, or incentive) within a contract.",
  ),
  notice_period_time_unit: field(Optional(Schema.String), "Notice period time unit."),
  is_effective_date_updated: field(Optional(Schema.Boolean), "Is Effective Date updated."),
  work_schedule_rules_version: field(Optional(Schema.String), "Work schedule rule version."),
  notice_period_after_probation: field(Optional(Schema.String), "Notice period after probation."),
  notice_period_during_probation: field(Optional(Schema.String), "Notice period during probation."),
  probation_period_type_for_definite: field(
    Optional(Schema.String),
    "Type of probation period for definite contracts.",
  ),
};

export const EorContractAmendmentSchema = Schema.Struct({
  ...EorContractAmendmentFields,
  readAt,
})
  .annotate({
    description: "Changes to EOR contracts, such as a new salary or job title.",
  })
  .pipe(Iceberg.identifier("id"));

export const ContractAdjustmentFields = {
  id: field(Schema.String, "ID of the adjustment."),
  file: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID of the file."),
        name: field(Optional(Schema.String), "Name of the file."),
        fileType: field(Optional(Schema.String), "Type of the file."),
      }),
    ),
    "Info for the attachment of adjustment.",
  ),
  title: field(Optional(Schema.String), "Title of the adjustment."),
  amount: field(Optional(Schema.String), "Amount of the adjustment."),
  status: field(Optional(Schema.String), "Adjustment status."),
  odp_only: field(
    Optional(Schema.Boolean),
    "Whether the adjustment is restricted to on-demand payroll and never attached to a regular payroll cycle.",
  ),
  created_at: field(Optional(Timestamp), "Time the adjustment was created."),
  updated_at: field(Optional(Timestamp), "Time the adjustment was last updated."),
  contract_id: field(
    Optional(Schema.String),
    "Identifier of the contract associated with the adjustment.",
  ),
  description: field(Optional(Schema.String), "Description of the adjustment."),
  cycle_reference: field(
    Optional(Schema.String),
    "Reference to the cycle associated with the adjustment.",
  ),
  move_next_cycle: field(
    Optional(Schema.Boolean),
    "If an adjustments can belong to another payroll cycle.",
  ),
  date_of_adjustment: field(Optional(Timestamp), "Date of the adjustment."),
  actual_end_cycle_date: field(Optional(Schema.String), "Date of the actual end cycle date."),
  adjustment_category_id: field(
    Optional(Schema.String),
    "Identifier of the adjustment category associated with the adjustment.",
  ),
  actual_start_cycle_date: field(Optional(Schema.String), "Date of the actual start cycle date."),
};

export const ContractAdjustmentSchema = Schema.Struct({
  ...ContractAdjustmentFields,
  readAt,
})
  .annotate({
    description: "Payroll adjustments on contracts: bonuses, deductions, expenses and more.",
  })
  .pipe(Iceberg.identifier("id"));

export const ContractMilestoneFields = {
  contract_id: field(Schema.String, "Contract in `contracts`."),
  id: field(StringId, "Milestone ID."),
  title: field(Schema.String, "Title of the milestone."),
  amount: field(Schema.String, "Amount to be paid for completing this milestone."),
  status: field(
    Schema.String,
    "Current status of the milestone, such as 'Pending Approval', 'Approved', or 'Completed'.",
  ),
  created_at: field(Schema.NullOr(Schema.String), "Creation date of the milestone."),
  description: field(Schema.String, "Detailed description of the milestone."),
  reported_by: field(
    Schema.Struct({
      id: field(Schema.optionalKey(Json), "Id."),
      full_name: field(
        Optional(Schema.String),
        "Full name of the person who reported the milestone.",
      ),
    }),
    "Information about the creator of the milestone.",
  ),
  reviewed_by: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Schema.optionalKey(Json), "Id."),
        full_name: field(
          Optional(Schema.String),
          "Full name of the person who reviewed the milestone.",
        ),
      }),
    ),
    "Information about the person who reviewed the milestone.",
  ),
  approval_requested: field(
    Schema.Boolean,
    "Whether approval has been requested for the milestone.",
  ),
};

export const ContractMilestoneSchema = Schema.Struct({
  ...ContractMilestoneFields,
  readAt,
})
  .annotate({
    description: "Milestones of milestone contracts, with the amount paid on approval.",
  })
  .pipe(Iceberg.identifier("id"));

export const OffCyclePaymentFields = {
  contract_id: field(Schema.String, "Contract in `contracts`."),
  id: field(Schema.String, "ID of the off-cycle payment."),
  amount: field(Schema.String, "Amount of the off-cycle payment."),
  status: field(Schema.NullOr(Schema.String), "Current status of the off-cycle payment."),
  created_at: field(Timestamp, "Timestamp when the off-cycle payment was created."),
  description: field(Schema.String, "Description or reason for the off-cycle payment."),
  reported_by: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      full_name: field(
        Optional(Schema.String),
        "Full name of the individual who reported the payment.",
      ),
    }),
    "Details of the person who reported the off-cycle payment.",
  ),
  currency_code: field(Schema.String, "Three-letter ISO currency code for the payment amount."),
  date_submitted: field(
    Timestamp,
    "Timestamp when the off-cycle payment was submitted, or when it was created if it was not submitted yet.",
  ),
  payment_due_date: field(
    Schema.String,
    "Due date of the off-cycle payment invoice (YYYY-MM-DD) in the contract timezone.",
  ),
};

export const OffCyclePaymentSchema = Schema.Struct({
  ...OffCyclePaymentFields,
  readAt,
})
  .annotate({ description: "Payments made outside the normal pay cycle." })
  .pipe(Iceberg.identifier("id"));

export const PaymentCycleFields = {
  key: field(Schema.String, "Contract ID and cycle ID, joined by `:`."),
  contract_id: field(Schema.String, "Contract in `contracts`."),
  id: field(Schema.String, "ID."),
  status: field(
    Schema.String,
    "Current status of the payment cycle: `active`, `upcoming`, `awaiting_payment`, `overdue`, `awaiting_invoice_submission`, `completed`.",
  ),
  due_date: field(Timestamp, "Time the payment is due."),
};

export const PaymentCycleSchema = Schema.Struct({
  ...PaymentCycleFields,
  readAt,
})
  .annotate({
    description: "Pay cycles of contractor contracts, with due dates.",
  })
  .pipe(Iceberg.identifier("key"));

export const ContractTaskFields = {
  contract_id: field(Schema.String, "Contract in `contracts`."),
  id: field(Schema.String, "ID of the task."),
  amount: field(Schema.String, "Monetary amount associated with the task."),
  status: field(Schema.NullOr(Schema.String), "Current status of the task."),
  attachment: field(
    Optional(
      Schema.Struct({
        key: field(Optional(Schema.String), "(Optional) The key for accessing the attachment."),
        filename: field(
          Optional(Schema.String),
          "(Optional) The name of the file attached to the task.",
        ),
      }),
    ),
    "Attachment.",
  ),
  description: field(Schema.String, "(Required) A brief description of the task."),
  date_submitted: field(Schema.String, "(Required) The date when the task was submitted."),
};

export const ContractTaskSchema = Schema.Struct({
  ...ContractTaskFields,
  readAt,
})
  .annotate({ description: "Tasks submitted on pay-as-you-go task contracts." })
  .pipe(Iceberg.identifier("id"));

export const ContractCustomFieldValueFields = {
  key: field(Schema.String, "Contract ID and field ID, joined by `:`."),
  contract_id: field(Schema.String, "Contract in `contracts`."),
  id: field(Schema.String, "UUID for the custom field value."),
  data: field(
    Schema.Struct({
      value: field(Optional(Schema.Finite), "Value."),
      text: field(Optional(Schema.String), "Text."),
      amount: field(Optional(Schema.Finite), "Amount."),
      currency: field(Optional(Schema.String), "Currency code in ISO 4217 format."),
      option: field(Optional(Schema.String), "Option."),
      options: field(Optional(Schema.Array(Schema.String)), "Options."),
    }),
    "Data.",
  ),
  name: field(Schema.String, "Name of the custom field."),
  type: field(
    Schema.String,
    "Type of the custom field: `text`, `number`, `currency`, `date`, `percentage`, `list`, `multiselect`, `hyperlink`.",
  ),
};

export const ContractCustomFieldValueSchema = Schema.Struct({
  ...ContractCustomFieldValueFields,
  readAt,
})
  .annotate({ description: "Custom field values of each contract." })
  .pipe(Iceberg.identifier("key"));

export const PeopleCustomFieldValueFields = {
  key: field(Schema.String, "Worker ID and field ID, joined by `:`."),
  worker_id: field(Schema.String, "Person in `people`, by `worker_id`."),
  id: field(Schema.String, "UUID for the custom field value."),
  data: field(
    Schema.Struct({
      value: field(Optional(Schema.Finite), "Value."),
      text: field(Optional(Schema.String), "Text."),
      amount: field(Optional(Schema.Finite), "Amount."),
      currency: field(Optional(Schema.String), "Currency code in ISO 4217 format."),
      option: field(Optional(Schema.String), "Option."),
      options: field(Optional(Schema.Array(Schema.String)), "Options."),
    }),
    "Data.",
  ),
  name: field(Schema.String, "Name of the custom field."),
  type: field(
    Schema.String,
    "Type of the custom field: `text`, `number`, `currency`, `date`, `percentage`, `list`, `multiselect`, `hyperlink`.",
  ),
};

export const PeopleCustomFieldValueSchema = Schema.Struct({
  ...PeopleCustomFieldValueFields,
  readAt,
})
  .annotate({ description: "Custom field values of each person." })
  .pipe(Iceberg.identifier("key"));

export const EorContractDetailsFields = {
  id: field(Schema.String, "ID of the Deel contract."),
  name: field(Optional(Schema.String), "Contract name."),
  team: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID of the team."),
        name: field(Optional(Schema.String), "Name of the team."),
      }),
    ),
    "Team of the contract.",
  ),
  salary: field(
    Optional(Schema.String),
    "Annual salary as a string to preserve decimal precision.",
  ),
  status: field(Optional(Schema.String), "Current status of the contract."),
  creator: field(
    Optional(
      Schema.Struct({
        name: field(Optional(Schema.String), "Name of the contract creator."),
        email: field(Optional(Schema.String), "Email address of the contract creator."),
        firstname: field(Optional(Schema.String), "First name of the contract creator."),
      }),
    ),
    "Person who created the contract.",
  ),
  currency: field(Optional(Schema.String), "Currency used in the contract."),
  employee: field(
    Optional(
      Schema.Struct({
        email: field(Optional(Schema.String), "Email of the employee."),
        pic_url: field(Optional(Schema.String), "URL to employee's picture."),
        last_name: field(Optional(Schema.String), "Last name of the employee."),
        first_name: field(Optional(Schema.String), "First name of the employee."),
        legal_name: field(Optional(Schema.String), "Legal name of the employee."),
        nationality: field(
          Optional(Schema.String),
          "Two letter country code of the employee nationality.",
        ),
      }),
    ),
    "Employee details.",
  ),
  end_date: field(Optional(Timestamp), "End date of the contract, if applicable."),
  holidays: field(Optional(Schema.Int), "Number of holidays for the contract."),
  timezone: field(Optional(Schema.String), "Timezone of the contract."),
  seniority: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.Finite), "ID of the seniority level."),
        name: field(Optional(Schema.String), "Name of the seniority level."),
      }),
    ),
    "Seniority level.",
  ),
  sick_days: field(
    Optional(
      Schema.Struct({
        max: field(Optional(Schema.String), "Maximum number of sick days allowed."),
        min: field(Optional(Schema.String), "Minimum number of sick days allowed."),
      }),
    ),
    "Allowed sick days range.",
  ),
  work_visa: field(Optional(Schema.Boolean), "Whether a work visa is required."),
  created_at: field(Optional(Timestamp), "Time the contract was created."),
  start_date: field(Optional(Timestamp), "Start date of the contract."),
  updated_at: field(Optional(Timestamp), "Time the contract was last updated."),
  description: field(Optional(Schema.String), "Contract description."),
  hourly_rate: field(
    Optional(Schema.String),
    "Hourly rate as a string to preserve decimal precision.",
  ),
  signed_date: field(Optional(Timestamp), "Time the contract was signed by both parties."),
  cancelled_at: field(Optional(Timestamp), "Time the contract was cancelled."),
  completed_at: field(Optional(Timestamp), "Time the contract was completed."),
  payroll_type: field(
    Optional(Schema.String),
    "Payroll frequency for the contract: `BIMONTHLY`, `MONTHLY`, `BIWEEKLY`, `WEEKLY`, `FOUR_WEEKLY`, `QUARTERLY`.",
  ),
  can_adjust_on: field(
    Optional(
      Schema.Struct({
        end: field(Optional(Schema.String), "End of the period when adjustments can be made."),
        start: field(Optional(Schema.String), "Start of the period when adjustments can be made."),
      }),
    ),
    "Time frame when adjustments can be made.",
  ),
  contract_type: field(Optional(Schema.String), "Type of contract: `eor`."),
  scope_of_work: field(Optional(Schema.String), "Description of job scope and responsibilities."),
  signing_bonus: field(Optional(Schema.String), "One-time bonus paid at contract sign."),
  time_off_type: field(
    Optional(Schema.String),
    "Type of time off policy: `STANDARD`, `SPECIFIC`, `PRORATED`.",
  ),
  deposit_months: field(Optional(Schema.String), "Number of deposit months required."),
  effective_date: field(Optional(Timestamp), "Time the contract is effective."),
  job_title_name: field(Optional(Schema.String), "Contract's job title."),
  completion_date: field(Optional(Timestamp), "Completion date of the contract."),
  employment_type: field(Optional(Schema.String), "Type of employment: `Full-time`, `Part-time`."),
  hris_profile_id: field(Optional(Schema.String), "HRIS profile ID linked to this contract."),
  client_signature: field(Optional(Schema.String), "Signature of the client."),
  client_signed_at: field(Optional(Timestamp), "Time the client signed the contract."),
  employment_costs: field(
    Optional(
      Schema.Struct({
        summary: field(
          Optional(
            Schema.Struct({
              salary: field(Optional(Schema.String), "Annual gross salary in local currency."),
              currency: field(Optional(Schema.String), "Local currency code (e.g., BRL, PLN)."),
              exchange_rate: field(
                Optional(Schema.String),
                "Exchange rate used to convert from local to supporting currency.",
              ),
              totals_formatted: field(
                Optional(Schema.Array(Json)),
                "Formatted summary totals in both local and supporting currencies.",
              ),
              supporting_currency: field(
                Optional(Schema.String),
                "Reference or secondary currency (e.g., USD) used for reporting totals.",
              ),
            }),
          ),
          "Top-level overview of costs, including key totals and currency metadata.",
        ),
        sections: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                name: field(
                  Optional(Schema.String),
                  "Internal identifier for the cost section (e.g., MONTHLY_EMPLOYMENT_BREAKDOWN).",
                ),
                label: field(Optional(Schema.String), "Display name for the cost section."),
                groups: field(
                  Optional(Schema.Array(Json)),
                  "Collections of related costs grouped under a common label.",
                ),
                totals: field(
                  Optional(Schema.Array(Json)),
                  "Overall totals for the section, summing all groups and standalone items.",
                ),
                is_summarized: field(
                  Optional(Schema.Boolean),
                  "Whether the section is presented in summarized form.",
                ),
                standalone_items: field(
                  Optional(Schema.Array(Json)),
                  "Cost items that do not belong to regular groups, often irregular or one-off costs.",
                ),
              }),
            ),
          ),
          "Detailed and categorized cost sections including grouped and standalone items.",
        ),
        additional_data: field(
          Optional(
            Schema.Struct({
              annual_notes: field(
                Optional(Schema.Array(Schema.String)),
                "Notes or assumptions specifically relevant to annual cost calculations.",
              ),
              monthly_notes: field(
                Optional(Schema.Array(Schema.String)),
                "Notes or assumptions specifically relevant to monthly cost calculations.",
              ),
              once_off_notes: field(
                Optional(Schema.Array(Schema.String)),
                "Notes regarding one-time costs or irregular payments in the quote.",
              ),
              additional_notes: field(
                Optional(Schema.Array(Schema.String)),
                "General conditions, assumptions, or fees that may apply to the quote.",
              ),
            }),
          ),
          "Supplementary notes and contextual information relevant to the cost quote.",
        ),
      }),
    ),
    "Detailed breakdown of employment costs including summary totals, sectioned cost groups, and additional context notes.",
  ),
  employment_state: field(Optional(Schema.String), "State of the employment."),
  hiring_objective: field(
    Optional(
      Schema.Struct({
        type: field(
          Optional(Schema.String),
          "Type: `EXPANDING_TO_NEW_COUNTRY`, `TEMP_EOR_OPENING_ENTITY`, `ONE_OFF_HIRE`, `CONVERTING_CONTRACTOR`, `OTHER`.",
        ),
        extra_info: field(Optional(Schema.String), "Extra info."),
      }),
    ),
    "Information about the hiring objective.",
  ),
  probation_period: field(Optional(Schema.Int), "Number of days in the probation period."),
  compensation_type: field(Optional(Schema.String), "Compensation type for the contract."),
  employee_signed_at: field(Optional(Timestamp), "Date and time when the employee signed."),
  employment_country: field(
    Optional(Schema.String),
    "Two letter country code of the employment country.",
  ),
  notice_period_type: field(Optional(Schema.String), "Type of notice period if applicable."),
  calculated_holidays: field(Optional(Schema.String), "Calculated number of holidays as a string."),
  original_start_date: field(Optional(Timestamp), "Originally planned start date."),
  work_hours_per_week: field(Optional(Schema.String), "Number of work hours per week."),
  contractor_signature: field(
    Optional(Schema.String),
    "Signature of the EOR entity representative.",
  ),
  contractor_signed_at: field(Optional(Timestamp), "Time the contractor signed the contract."),
  effective_plain_date: field(Optional(Schema.String), "Effective date in plain format."),
  fixed_adjustment_ids: field(
    Optional(Schema.Array(Schema.String)),
    "List of fixed adjustment ids.",
  ),
  invited_client_email: field(Optional(Schema.String), "Email address of the invited client."),
  last_quote_rejection: field(
    Optional(
      Schema.Struct({
        created_at: field(Optional(Schema.String), "Timestamp of when the rejection was made."),
        rejected_by: field(
          Optional(
            Schema.Struct({
              name: field(Optional(Schema.String), "Full name of the rejecting person."),
              profile_public_id: field(
                Optional(Schema.String),
                "Public identifier for the rejecting person's profile.",
              ),
            }),
          ),
          "Details of the person who rejected.",
        ),
        rejection_type: field(Optional(Schema.String), "Type of rejection."),
        rejection_reason: field(Optional(Schema.String), "Reason why the rejection occurred."),
        rejection_message: field(
          Optional(Schema.String),
          "Optional message explaining the rejection.",
        ),
      }),
    ),
    "Timestamp of last quote rejection.",
  ),
  completion_plain_date: field(
    Optional(Schema.String),
    "Completion date of the contract in plain contract.",
  ),
  is_onboarding_on_hold: field(
    Optional(Schema.Boolean),
    "Whether onboarding is currently on hold or not.",
  ),
  monthly_employer_cost: field(Optional(Schema.String), "Monthly cost to the employer."),
  work_arrangement_type: field(
    Optional(Schema.String),
    "Work arrangement type of the EOR contract (Deel Field Solutions classification).",
  ),
  employee_late_sign_start: field(
    Optional(Timestamp),
    "Date when employee signed late, if applicable.",
  ),
  is_early_invoice_enabled: field(
    Optional(Schema.Boolean),
    "Whether early invoicing is enabled or not.",
  ),
  onboarding_step_duration: field(Optional(Schema.Int), "Duration of onboarding steps in days."),
  signing_bonus_payout_type: field(
    Optional(Schema.String),
    "Defines when the signing bonus is paid.",
  ),
  variable_compensation_ids: field(
    Optional(Schema.Array(Schema.String)),
    "List of variable compensation IDs.",
  ),
  can_remind_employee_to_sign: field(
    Optional(Schema.Boolean),
    "Whether reminders to sign the employee resignation can be sent to the employee or not.",
  ),
  initial_effective_plain_date: field(
    Optional(Schema.String),
    "Initial effective date in plain format.",
  ),
  is_foreign_currency_contract: field(
    Optional(Schema.Boolean),
    "Whether the contract uses foreign currency or not.",
  ),
  is_employee_onboarding_delayed: field(
    Optional(Schema.Boolean),
    "Determines if the invite for employee onboarding should be dispatch manually.",
  ),
  monthly_eor_management_fee_usd: field(
    Optional(Schema.String),
    "Monthly EOR management fee in USD.",
  ),
  work_schedule_assignment_settings: field(
    Optional(Schema.String),
    "Work schedule assignment setting: `NOT_AVAILABLE`, `SPECIFIC_SCHEDULES`, `GENERAL_SCHEDULES`, `ONE_TIME_AMENDMENT`.",
  ),
  probation_period_type_for_definite: field(
    Optional(Schema.String),
    "Probation period type for definite contracts.",
  ),
};

export const EorContractDetailsSchema = Schema.Struct({ ...EorContractDetailsFields, readAt })
  .annotate({ description: "Full details of each EOR contract, with pay and employer costs." })
  .pipe(Iceberg.identifier("id"));

export const EorContractOffboardingFields = {
  id: field(Schema.String, "ID of the offboarding request."),
  end_date: field(Optional(Timestamp), "Definitive contract end date."),
  documents: field(
    Optional(
      Schema.Struct({
        supporting: field(
          Schema.Array(
            Schema.Struct({
              id: field(Schema.String, "ID of the file."),
              name: field(Schema.String, "Name of the file."),
              type: field(Schema.String, "Type/extension of the file."),
              created_at: field(Timestamp, "Date and time the file was created."),
              updated_at: field(Timestamp, "Date and time the file was updated."),
              is_additional_supporting_document: field(
                Schema.Boolean,
                "Whether this is an additional supporting document added after the initial submission.",
              ),
            }),
          ),
          "Supporting documents.",
        ),
        offboarding: field(
          Schema.Array(
            Schema.Struct({
              id: field(
                Optional(Schema.String),
                "ID of the document set shared with the employee.",
              ),
              files: field(Schema.Array(Json), "Files of the document set."),
              status: field(Schema.String, "Current status of the document review."),
              created_at: field(Optional(Timestamp), "Date and time the document set was created."),
              updated_at: field(Optional(Timestamp), "Date and time the document set was updated."),
              reviewed_at: field(Optional(Timestamp), "Time the document was reviewed."),
              reviewed_by: field(
                Optional(Schema.String),
                "Name of the reviewer for this document.",
              ),
              reviewer_type: field(
                Schema.String,
                "Type of reviewer for this document: `CLIENT`, `EMPLOYEE`.",
              ),
              reviewer_feedback: field(
                Optional(Schema.String),
                "Feedback provided by the reviewer.",
              ),
              notification_instructions: field(
                Optional(Schema.String),
                "HTML instructions for the reviewer notification.",
              ),
              is_employee_notification_required: field(
                Schema.Boolean,
                "Whether the employee should be notified about this document review.",
              ),
            }),
          ),
          "Document set shared that requires client or employee review.",
        ),
      }),
    ),
    "Document management structure for termination workflow including review processes and supporting documents.",
  ),
  created_at: field(Optional(Timestamp), "Date and time the offboarding request was created."),
  updated_at: field(Optional(Timestamp), "Date and time the offboarding request was updated."),
  contract_id: field(Schema.String, "Contract in `contracts`."),
  is_sensitive: field(Optional(Schema.Boolean), "Whether the offboarding request is sensitive."),
  request_data: field(
    Optional(
      Schema.Struct({
        reason: field(Optional(Schema.String), "Reason for the termination."),
        end_date: field(Optional(Timestamp), "Definitive contract end date."),
        reason_detail: field(
          Optional(Schema.String),
          "Optional field to describe the reason behind the resignation request.",
        ),
        used_time_off: field(
          Optional(
            Schema.Struct({
              time_offs: field(Schema.Array(Json), "Time off taken."),
              additional_details: field(
                Optional(
                  Schema.Struct({
                    notes: field(
                      Optional(Schema.String),
                      "Additional notes or comments about the time-off data.",
                    ),
                    updated_by: field(
                      Optional(Schema.String),
                      "Person or system that last updated the time-off data.",
                    ),
                    last_updated_at: field(
                      Optional(Timestamp),
                      "Time the time-off data was last updated.",
                    ),
                  }),
                ),
                "More about the time-off data.",
              ),
              is_deel_pto_confirmed: field(
                Schema.Boolean,
                "Whether the PTO allocation has been confirmed by Deel's system.",
              ),
            }),
          ),
          "Time-off usage data including policy information and tracking periods.",
        ),
        desired_end_date: field(Optional(Schema.String), "Desired end date."),
        eligible_for_rehire: field(
          Optional(Schema.String),
          "Parameter to inform whether it would be possible for the client to hire the employee again.",
        ),
        eligible_for_rehire_reason: field(
          Optional(Schema.String),
          "Describe if the option DONT_KNOW was selected on eligible_for_rehire.",
        ),
      }),
    ),
    "What was asked for in the offboarding request.",
  ),
  desired_end_date: field(Optional(Timestamp), "Desired end date."),
};

export const EorContractOffboardingSchema = Schema.Struct({
  ...EorContractOffboardingFields,
  readAt,
})
  .annotate({ description: "Offboarding requests of EOR contracts." })
  .pipe(Iceberg.identifier("id"));
