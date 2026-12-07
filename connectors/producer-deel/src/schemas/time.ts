import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, readAt, readTime, Timestamp } from "./shared";

export const TimeOffFields = {
  id: field(Schema.String, "Time off id."),
  amount: field(Schema.String, "Amount of time off."),
  reason: field(Optional(Schema.String), "Reason for time off."),
  status: field(
    Optional(Schema.String),
    "Status of time off: `REQUESTED`, `APPROVED`, `REJECTED`, `USED`, `CANCELED`, `DELETED`.",
  ),
  is_paid: field(Schema.Boolean, "Is time off paid."),
  end_date: field(Schema.String, "End date of time off."),
  created_at: field(Timestamp, "Time off creation date."),
  deleted_at: field(Optional(Timestamp), "Time off deletion date."),
  start_date: field(Schema.String, "Start date of time off."),
  updated_at: field(Timestamp, "Time off update date."),
  approved_at: field(Optional(Timestamp), "Time off approval date."),
  canceled_at: field(Optional(Timestamp), "Time off cancellation date."),
  description: field(Optional(Schema.String), "Time off description."),
  contract_oid: field(Optional(Schema.String), "Contract id."),
  requested_at: field(Schema.String, "Time off request date."),
  half_end_date: field(Schema.Boolean, "Is half end date."),
  time_off_type: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Time off type id."),
        name: field(Schema.String, "Time off type name."),
        policy: field(
          Optional(
            Schema.Struct({
              id: field(Schema.String, "Policy id."),
              name: field(Schema.String, "Custom name given to policy during policy creation."),
              policy_type: field(
                Schema.Struct({
                  id: field(Schema.String, "Policy type id."),
                  name: field(
                    Schema.String,
                    "Depicts the type of policy, like VACATION, SICK etc.",
                  ),
                }),
                "Policy type.",
              ),
            }),
          ),
          "Policy.",
        ),
      }),
    ),
    "Time off type.",
  ),
  half_start_date: field(Schema.Boolean, "Is half start date."),
  time_off_origin: field(Optional(Schema.String), "Time off origin."),
  deduction_amount: field(Optional(Schema.String), "Deduction amount."),
  entitlement_unit: field(
    Schema.String,
    "Unit in which the time off usage and entitlement are calculated: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
  ),
  time_off_dailies: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Time off daily id."),
          date: field(Schema.String, "Time off daily date."),
          type: field(
            Schema.String,
            "Time off daily type: `WORKING_DAY`, `NON_WORKING_DAY`, `HOLIDAY`, `FORFAIT_HOUR_DAY`.",
          ),
          amount: field(Schema.String, "Time off daily amount."),
          created_at: field(Timestamp, "Time off daily creation date."),
          updated_at: field(Timestamp, "Time off daily update date."),
          description: field(Optional(Schema.String), "Time off daily description."),
          time_off_id: field(Schema.String, "Time off id."),
        }),
      ),
    ),
    "Time off dailies.",
  ),
  time_off_type_id: field(Schema.String, "Time off type id."),
  recipient_profile: field(
    Optional(
      Schema.Struct({
        hris_profile_id: field(Optional(Schema.String), "Recipient hris profile id."),
        organization_id: field(Optional(Schema.String), "Recipient organization id."),
        client_profile_id: field(Optional(Schema.String), "Recipient client profile id."),
      }),
    ),
    "Recipient profile.",
  ),
  requester_profile: field(
    Optional(
      Schema.Struct({
        hris_profile_id: field(Optional(Schema.String), "Request hris profile id."),
        organization_id: field(Optional(Schema.String), "Request organization id."),
        client_profile_id: field(Optional(Schema.String), "Request client profile id."),
      }),
    ),
    "Requester profile.",
  ),
  custom_field_values: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          value: field(
            Schema.NullOr(Schema.String),
            "Submitted value for the custom field, serialized as text.",
          ),
          field_id: field(Schema.String, "Id of the custom field this value answers."),
        }),
      ),
    ),
    "Answers to the custom fields the request policy declares.",
  ),
  time_off_percentage: field(Optional(Schema.String), "Time off percentage."),
  is_end_date_estimated: field(Optional(Schema.Boolean), "Is end date estimated."),
  other_type_description: field(Optional(Schema.String), "Other type description."),
};

export const TimeOffSchema = Schema.Struct({ ...TimeOffFields })
  .annotate({
    description: "Time-off requests, including deleted ones (status `DELETED`).",
  })
  .pipe(Iceberg.identifier("id"));

export const TimeOffPolicyFields = {
  id: field(Schema.String, "Policy UID."),
  name: field(Schema.String, "Policy name."),
  created_at: field(Timestamp, "Time the policy was created."),
  leave_type: field(Schema.String, "Type of leave policy: `SHORT_TERM_LEAVE`, `LONG_TERM_LEAVE`."),
  updated_at: field(Timestamp, "Time the policy was last updated."),
  description: field(Optional(Schema.String), "Policy description."),
  policy_type: field(
    Schema.Struct({
      id: field(Schema.String, "Policy type UID."),
      name: field(Schema.String, "Policy type name."),
    }),
    "Details of the policy type associated with this policy.",
  ),
  payment_type: field(
    Schema.String,
    "Type of payment for the time off: `PAID`, `UNPAID`, `PARTIALLY_PAID`.",
  ),
  custom_fields: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "Custom field id."),
        key: field(Schema.String, "Machine key, unique within the policy."),
        name: field(Schema.String, "Human-facing field name shown on the request form."),
        schema: field(
          Schema.Struct({
            enum: field(
              Optional(Schema.Array(Schema.String)),
              "Allowed values, when the field is a closed list.",
            ),
            type: field(
              Schema.String,
              "Value type of the field: `string`, `number`, `boolean`, `date`, `datetime`.",
            ),
            is_nullable: field(Schema.Boolean, "Whether the field accepts a null answer."),
          }),
          "Value type plus shape/constraints of the field.",
        ),
        field_requirement: field(
          Schema.String,
          "Whether an answer is mandatory, and under which conditions: `ALWAYS_REQUIRED`, `REQUIRED_CONDITIONALLY`, `OPTIONAL`.",
        ),
        requirement_conditions: field(
          Optional(Schema.Array(Json)),
          "Present only for a REQUIRED_CONDITIONALLY field: the conditions under which it becomes required.",
        ),
      }),
    ),
    "Custom fields the policy declares.",
  ),
  tracking_unit: field(
    Optional(Schema.String),
    "Unit of time used for calculating tracking periods: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
  ),
  is_event_based: field(
    Schema.Boolean,
    "Whether the policy's base allowance accrues based on an event (e.g., a life event like child birth) rather than on a time-based schedule.",
  ),
  time_off_types: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "Time-off type UID."),
        name: field(Schema.String, "Time-off type name."),
        description: field(Optional(Schema.String), "Time-off type description."),
      }),
    ),
    "Time off types.",
  ),
  tracking_cadence: field(
    Schema.String,
    "Cadence of the tracking period: `FIXED_DAY`, `ANNIVERSARY`, `NOT_SPECIFIED`.",
  ),
  has_custom_fields: field(
    Schema.Boolean,
    "Whether the policy collects any custom field answers on its requests.",
  ),
  policy_allowances: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "Policy allowance UID."),
        type: field(
          Schema.String,
          "Type of policy allowance: `BASE_ALLOWANCE`, `ADDITIONAL_ALLOWANCE`.",
        ),
        accrual_type: field(
          Schema.String,
          "Determines how and when profiles earn this allowance: LUMPSUM (accrued all at once at the start of the tracking period), TIMEFRAME (accrued periodically, e.g: `LUMPSUM`, `TIMEFRAME`, `EVENT`, `TIME_OFF_IN_LIEU`, `HOURLY`, `NO_AUTO_ACCRUAL`, `WORK_SCHEDULE`.",
        ),
        accrual_unit: field(
          Optional(Schema.String),
          "Unit for how long are the accrual period in each tracking period: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
        ),
        rollover_type: field(
          Schema.String,
          "Defines if the rollover carryover treatment for the policy allowance: `NO_ROLLOVER`, `PAY_OUT`, `CARRY_OVER`, `CARRY_OVER_PAY_OUT`.",
        ),
        entitlement_unit: field(
          Optional(Schema.String),
          "Unit for the entitled allowance: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
        ),
        accrual_unit_amount: field(
          Optional(Schema.Finite),
          "Amount of time units for how long are the accrual period in each tracking period.",
        ),
        hourly_accrual_mode: field(
          Optional(Schema.String),
          "How the rate of an HOURLY or WORK_SCHEDULE allowance is set: BY_HOURS (hours earned per a number of hours) or BY_PERCENTAGE (a percentage of the hours, HOURLY only).",
        ),
        balance_tracking_type: field(
          Schema.String,
          "Defines if the balance tracking is flexible or inflexible: `INFLEXIBLE`, `FLEXIBLE_NO_LIMIT`, `FLEXIBLE_CUSTOM_AMOUNT`, `FLEXIBLE_UP_TO_YEARLY_ALLOWANCE`.",
        ),
        entitlement_start_date: field(
          Optional(Schema.String),
          "Start date for the entitlement, if applicable.",
        ),
        entitlement_start_type: field(
          Schema.String,
          "Defines when the workers start to receive their allowance: `IMMEDIATELY`, `FIXED_PERIOD`, `FIXED_DAY`.",
        ),
        entitlement_start_unit: field(
          Optional(Schema.String),
          "Unit for the entitlement start period, if applicable: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
        ),
        is_unlimited_allowance: field(Schema.Boolean, "Whether the allowance is unlimited."),
        entitlement_unit_amount: field(
          Optional(Schema.Finite),
          "Amount of time units for the entitled allowance.",
        ),
        hourly_accrual_based_on: field(
          Optional(Schema.String),
          "Hours that count toward an HOURLY allowance: HOURS_WORKED_ONLY (only hours worked) or ALL_PAID_HOURS (hours worked and paid time off).",
        ),
        accrual_application_type: field(
          Optional(Schema.String),
          "Defines when the accruals are applied: `BEGIN_OF_CYCLE`, `END_OF_CYCLE`, `BEGIN_OF_NEXT_CYCLE`.",
        ),
        is_bank_holidays_enabled: field(
          Schema.Boolean,
          "Whether bank holidays are enabled used considered non-working days when calculating leave usage for this allowance.",
        ),
        rollover_expiration_unit: field(
          Optional(Schema.String),
          "Unit for the rollover expiration period, if applicable: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
        ),
        hourly_entitlement_amount: field(
          Optional(Schema.Finite),
          "Hours earned per hour on an HOURLY allowance (hours worked) or a WORK_SCHEDULE allowance (hours scheduled).",
        ),
        rollover_limit_unit_amount: field(
          Optional(Schema.Finite),
          "Maximum amount that can be rolled over, if applicable.",
        ),
        entitlement_expiration_unit: field(
          Optional(Schema.String),
          "Unit for the entitlement expiration period, if applicable: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
        ),
        entitlement_start_unit_amount: field(
          Optional(Schema.Finite),
          "Amount of time units for the entitlement start period, if applicable.",
        ),
        max_accrual_per_tracking_period: field(
          Optional(Schema.Finite),
          "Maximum number of hours a worker can earn in one tracking period on an HOURLY or WORK_SCHEDULE allowance.",
        ),
        rollover_expiration_unit_amount: field(
          Optional(Schema.Finite),
          "Amount of time units for the rollover expiration period, if applicable.",
        ),
        entitlement_expiration_unit_amount: field(
          Optional(Schema.Finite),
          "Amount of time units for the entitlement expiration period, if applicable.",
        ),
        part_time_prorated_entitlement_unit_amount: field(
          Optional(Schema.Finite),
          "Amount of time units for part-time prorated entitlement, if applicable.",
        ),
        should_zero_out_negative_balances_on_rollover: field(
          Schema.Boolean,
          "Whether negative balances should be zeroed out on rollover.",
        ),
        balance_tracking_flexible_custom_request_amount: field(
          Optional(Schema.Finite),
          "Limit allowed for the worker balance to be negative.",
        ),
      }),
    ),
    "Details of the policy allowances associated with this policy.",
  ),
  notice_period_unit: field(
    Optional(Schema.String),
    "Unit of time used for calculating the notice period, if applicable: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
  ),
  request_start_type: field(
    Schema.String,
    "Defines when a the worker can start to request leaves: `IMMEDIATELY`, `FIXED_PERIOD`.",
  ),
  request_start_unit: field(
    Optional(Schema.String),
    "Unit of time used for calculating the request start period, if applicable: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
  ),
  tracking_start_date: field(
    Optional(Schema.String),
    "Start date for tracking periods, if applicable.",
  ),
  overlap_request_type: field(
    Schema.String,
    "Defines if overlap requests are allowed or not: `ALLOWED`, `NOT_ALLOWED`, `ALLOWED_WITH_INTERRUPTION`.",
  ),
  tracking_unit_amount: field(Optional(Schema.Finite), "Amount of the tracking unit."),
  time_off_request_type: field(
    Schema.String,
    "Type of time off request: `HALF_DAY`, `HOURLY`, `FULL_DAY`, `PERCENTAGE`, `PARTIAL_HOURS`.",
  ),
  is_attachment_required: field(
    Schema.Boolean,
    "Whether an attachment is required for the time off request.",
  ),
  assigned_profiles_count: field(Schema.Int, "Count of profiles assigned to this policy."),
  is_description_required: field(
    Schema.Boolean,
    "Whether a description is required for the time off request.",
  ),
  notice_period_unit_amount: field(
    Optional(Schema.Finite),
    "Amount of time units used for calculating the notice period, if applicable.",
  ),
  request_start_unit_amount: field(
    Optional(Schema.Finite),
    "Amount of time units used for calculating the request start period, if applicable.",
  ),
  is_requiring_custom_fields: field(
    Schema.Boolean,
    "Whether at least one of the policy's custom fields can be mandatory (ALWAYS_REQUIRED or REQUIRED_CONDITIONALLY).",
  ),
  policy_allowance_proration: field(
    Schema.Struct({
      rounding_mode: field(
        Schema.String,
        "How the accrued time off of the policy is rounded: `NONE`, `BAND`, `UP`, `DOWN`, `NEAREST`.",
      ),
      rounding_increment: field(
        Schema.NullOr(Schema.Finite),
        "Step that accrued amounts are rounded to, in the entitlement unit of the policy (for example 0.25, 0.5 or 1 day).",
      ),
      is_prorated_on_hire: field(Schema.Boolean, "Whether the allowance is prorated on hire."),
      rounding_application: field(
        Schema.String,
        "When the rounding applies: `EVERY_ACCRUAL`, `END_OF_PERIOD`.",
      ),
      is_prorated_on_termination: field(
        Schema.Boolean,
        "Whether the allowance is prorated on termination.",
      ),
      part_time_worker_treatment_type: field(
        Schema.String,
        "Defines how the allowance is prorated for part-time workers: `SAME_AS_FTE`, `PERCENTAGE_OF_FTE`, `BASED_ON_WORK_HOURS`, `BASED_ON_WORK_DAYS`, `CUSTOM_ENTITLEMENT`.",
      ),
      part_time_worker_treatment_specific_amount: field(
        Optional(Schema.Finite),
        "Specific amount for part-time worker treatment, if applicable.",
      ),
    }),
    "Details of the proration rules for the policy allowance.",
  ),
  retrospective_request_type: field(
    Schema.String,
    "Defines if retrospective requests are allowed or not: `ALLOWED`, `NOT_ALLOWED`.",
  ),
  interrupting_policy_type_codes: field(
    Schema.NullOr(Schema.Array(Schema.String)),
    "Policy type codes whose approved requests interrupt requests of this policy.",
  ),
  auto_approval_inactivity_time_unit: field(
    Optional(Schema.String),
    "Unit of time used for calculating the auto-approval after inactivity on reviewing the leave, if applicable: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
  ),
  should_allow_editing_past_time_offs: field(
    Schema.Boolean,
    "Whether users are allowed to edit past time off requests.",
  ),
  auto_approval_inactivity_time_unit_amount: field(
    Optional(Schema.Finite),
    "Amount of time units used for calculating the auto-approval after inactivity on reviewing the leave, if applicable.",
  ),
};

export const TimeOffPolicySchema = Schema.Struct({
  ...TimeOffPolicyFields,
  readAt,
})
  .annotate({
    description: "Time-off policies, with their allowances and rules.",
  })
  .pipe(Iceberg.identifier("id"));

export const TimesheetFields = {
  id: field(Schema.String, "ID."),
  type: field(Schema.String, "Deprecated - it is always 'work'."),
  scale: field(Optional(Schema.String), "Predefined scale used to calculate the timesheet amount."),
  status: field(Schema.NullOr(Schema.String), "Current processing status of the timesheet."),
  contract: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      type: field(Schema.String, "Type of a contract."),
      title: field(Schema.String, "Human-readable title of the contract."),
    }),
    "Contract associated with this timesheet.",
  ),
  quantity: field(
    Schema.NullOr(Schema.Finite),
    "Quantity of work units (hours, days, etc.) used to calculate the total amount.",
  ),
  worksheet: field(
    Schema.NullOr(
      Schema.Struct({
        days: field(Schema.Finite, "Number of days reported."),
        hours: field(Schema.Finite, "Number of hours reported."),
        weeks: field(Schema.Finite, "Number of weeks reported."),
        minutes: field(Schema.Finite, "Number of minutes reported."),
      }),
    ),
    "Breakdown of time worked across different units.",
  ),
  attachment: field(
    Optional(
      Schema.Struct({
        key: field(Schema.String, "Deprecated."),
        filename: field(
          Schema.String,
          "Original filename you used to upload using attachments end-point.",
        ),
      }),
    ),
    "This object is used for linking file attachments to your records.",
  ),
  created_at: field(Timestamp, "Time the timesheet was created (ISO-8601)."),
  description: field(Schema.String, "Human-readable description of the work performed."),
  reported_by: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      full_name: field(
        Optional(Schema.String),
        "Full name of the user who submitted the timesheet.",
      ),
    }),
    "User who submitted the timesheet.",
  ),
  reviewed_by: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        remarks: field(Schema.String, "Reviewer remarks or decision notes."),
        full_name: field(Optional(Schema.String), "Full name of the reviewer."),
        reviewed_at: field(Timestamp, "Time the review occurred (ISO-8601)."),
      }),
    ),
    "Reviewer information if the timesheet has been reviewed.",
  ),
  custom_scale: field(
    Optional(Schema.String),
    "Custom scale label defined by the client for non-standard billing rates.",
  ),
  total_amount: field(
    Schema.String,
    "Total monetary value equal to quantity times rate of active work statement plus any bonus.",
  ),
  currency_code: field(Schema.NullOr(Schema.String), "ISO 4217 currency code used for the amount."),
  payment_cycle: field(
    Optional(
      Schema.Struct({
        end_date: field(Optional(Timestamp), "End date of the payment cycle (ISO-8601)."),
        start_date: field(Optional(Timestamp), "Start date of the payment cycle (ISO-8601)."),
      }),
    ),
    "Payment cycle associated with this timesheet.",
  ),
  date_submitted: field(
    Schema.NullOr(Timestamp),
    "Time the timesheet was submitted for review (ISO-8601).",
  ),
  hourly_report_preset: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        rate: field(Optional(Schema.Finite), "Hourly rate of the related timesheet preset."),
        title: field(Optional(Schema.String), "Title of the related timesheet preset."),
        description: field(Optional(Schema.String), "Description of the related timesheet preset."),
      }),
    ),
    "Timesheet preset linked to this entry, if any.",
  ),
};

export const TimesheetSchema = Schema.Struct({ ...TimesheetFields, readTime })
  .annotate({
    description: "Timesheet entries that contractors submit on hourly and pay-as-you-go contracts.",
  })
  .pipe(Iceberg.identifier("id"));

export const TimeOffEntitlementFields = {
  hris_profile_id: field(Schema.String, "Person in `people`, by `id`."),
  id: field(Schema.String, "Entitlement ID."),
  used: field(Optional(Schema.String), "Used time off."),
  events: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Event ID."),
          type: field(Schema.String, "Event type."),
          amount: field(Schema.String, "Event amount."),
          policy_id: field(Schema.String, "Policy ID."),
          created_at: field(Timestamp, "Event creation date."),
          event_date: field(Optional(Timestamp), "Event date."),
          profile_id: field(Schema.String, "Profile ID."),
          updated_at: field(Timestamp, "Event update date."),
          description: field(Optional(Schema.String), "Event description."),
          time_off_id: field(Optional(Schema.String), "Time off ID."),
          accrual_date: field(Optional(Timestamp), "Accrual date."),
          expiration_date: field(Optional(Timestamp), "Expiration date."),
          tracking_period: field(Timestamp, "Tracking period."),
          rollover_tracking_period: field(Optional(Timestamp), "Rollover tracking period."),
        }),
      ),
    ),
    "Events.",
  ),
  policy: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Policy ID."),
        name: field(Schema.String, "Policy name."),
        created_at: field(Timestamp, "Policy creation date."),
        leave_type: field(
          Optional(Schema.String),
          "Leave type: `SHORT_TERM_LEAVE`, `LONG_TERM_LEAVE`.",
        ),
        updated_at: field(Timestamp, "Policy update date."),
        description: field(Optional(Schema.String), "Policy description."),
        policy_type: field(
          Optional(
            Schema.Struct({
              id: field(Schema.String, "Policy type ID."),
              name: field(Schema.String, "Policy type name."),
            }),
          ),
          "Policy type.",
        ),
        tracking_unit: field(
          Optional(Schema.String),
          "Tracking unit: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
        ),
        policy_type_id: field(Optional(Schema.String), "Policy type ID."),
        time_off_types: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                id: field(Schema.String, "Time off type ID."),
                name: field(Schema.String, "Time off type name."),
              }),
            ),
          ),
          "Time off types.",
        ),
        tracking_cadence: field(
          Optional(Schema.String),
          "Tracking cadence: `FIXED_DAY`, `ANNIVERSARY`, `NOT_SPECIFIED`.",
        ),
        tracking_start_date: field(Optional(Schema.String), "Tracking start date."),
        tracking_unit_amount: field(Optional(Schema.String), "Tracking unit amount."),
      }),
    ),
    "Policy.",
  ),
  accrued: field(Optional(Schema.String), "Accrued time off."),
  expired: field(Optional(Schema.String), "Expired time off."),
  approved: field(Optional(Schema.String), "Approved time off."),
  allowance: field(Optional(Schema.String), "Time off allowance."),
  available: field(Schema.NullOr(Schema.String), "Available time off."),
  requested: field(Optional(Schema.String), "Requested time off."),
  rollovers: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          amount: field(Schema.String, "Amount."),
          expiration_date: field(Optional(Timestamp), "Rollover expiration date."),
          rollover_tracking_period: field(Timestamp, "Rollover tracking period."),
        }),
      ),
    ),
    "Rollovers.",
  ),
  accrual_unit: field(
    Optional(Schema.String),
    "Accrual unit: `HOUR`, `BUSINESS_DAY`, `CALENDAR_DAY`, `WEEK`, `MONTH`, `YEAR`.",
  ),
  country_data: field(
    Optional(
      Schema.Struct({
        pa_vacation: field(
          Optional(
            Schema.Struct({
              cycle_end: field(
                Optional(Schema.String),
                "Last day of the current 11-month vacation cycle.",
              ),
              cycle_start: field(
                Optional(Schema.String),
                "First day of the current 11-month vacation cycle.",
              ),
              credited_days: field(
                Optional(Schema.String),
                "Days of service counted so far in the current cycle: the calendar days from cycle_start up to, but not including, the evaluation date, minus non_credited_days.",
              ),
              non_credited_days: field(
                Optional(Schema.String),
                "Days in the current cycle up to the evaluation date that do not count as service, such as approved vacation days when the policy does not count vacation as service.",
              ),
              earned_in_current_cycle: field(
                Optional(Schema.String),
                "Vacation days earned so far in the current cycle: credited_days divided by 11, in full precision.",
              ),
            }),
          ),
          "Panama only.",
        ),
      }),
    ),
    "Country-specific data for the entitlement.",
  ),
  future_events: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Event ID."),
          type: field(Schema.String, "Event type."),
          amount: field(Schema.String, "Event amount."),
          policy_id: field(Schema.String, "Policy ID."),
          created_at: field(Timestamp, "Event creation date."),
          event_date: field(Optional(Timestamp), "Event date."),
          profile_id: field(Schema.String, "Profile ID."),
          updated_at: field(Timestamp, "Event update date."),
          description: field(Optional(Schema.String), "Event description."),
          time_off_id: field(Optional(Schema.String), "Time off ID."),
          accrual_date: field(Optional(Timestamp), "Accrual date."),
          expiration_date: field(Optional(Timestamp), "Expiration date."),
          tracking_period: field(Timestamp, "Tracking period."),
          rollover_tracking_period: field(Optional(Timestamp), "Rollover tracking period."),
        }),
      ),
    ),
    "Future events.",
  ),
  accrual_amount: field(Optional(Schema.String), "Accrual amount."),
  tracking_period: field(Schema.String, "Tracking period."),
  balance_adjusted: field(Optional(Schema.String), "Balance adjusted."),
  time_off_event_id: field(Optional(Schema.String), "Time off event ID."),
  upcoming_accruals: field(Optional(Schema.String), "Upcoming accruals."),
  total_entitlements: field(Schema.String, "Total entitlements."),
  past_tracking_periods: field(Optional(Schema.Array(Schema.String)), "Past tracking periods."),
  is_allowance_unlimited: field(Schema.Boolean, "True when the allowance is unlimited."),
  tracking_period_end_date: field(Schema.NullOr(Schema.String), "Tracking period end date."),
};

export const TimeOffEntitlementSchema = Schema.Struct({
  ...TimeOffEntitlementFields,
  readAt,
})
  .annotate({ description: "Time-off balances of each person, per policy." })
  .pipe(Iceberg.identifier("id"));

export const TimeOffEventFields = {
  id: field(Schema.String, "Time off event id."),
  type: field(Schema.String, "Type of event."),
  policy_id: field(Schema.String, "Policy id."),
  created_at: field(Timestamp, "Time off creation date."),
  updated_at: field(Timestamp, "Time off update date."),
  event_details: field(
    Schema.Struct({
      birth_date: field(Optional(Schema.String), "Start date of the time off."),
      adoption_date: field(Optional(Schema.String), "End date of the time off."),
      was_premature_birth: field(Optional(Schema.Boolean), "Was the child born prematurely?."),
      estimated_birth_date: field(Optional(Schema.String), "Estimated date of the child birth."),
      had_multiple_children: field(
        Optional(Schema.Boolean),
        "Was it the birth of multiple children?.",
      ),
      estimated_adoption_date: field(
        Optional(Schema.String),
        "Estimated date of the child adoption.",
      ),
    }),
    "Details of the time off event.",
  ),
  hris_profile_id: field(Schema.String, "Worker hris profile id."),
  time_off_type_id: field(Schema.String, "Time off type id."),
};

export const TimeOffEventSchema = Schema.Struct({
  ...TimeOffEventFields,
  readAt,
})
  .annotate({
    description: "Life events that start event-based leave, such as a birth, per person.",
  })
  .pipe(Iceberg.identifier("id"));

export const ShiftFields = {
  meta: field(
    Optional(
      Schema.Struct({
        end: field(
          Schema.Struct({
            date: field(Schema.String, "Shift end date."),
            time: field(Schema.String, "Shift end time in HH:mm format."),
            is_rest_day: field(Schema.Boolean, "Whether it is a rest day."),
            is_public_holiday: field(Schema.Boolean, "Whether it is a public holiday."),
          }),
          "End.",
        ),
        start: field(
          Schema.Struct({
            date: field(Schema.String, "Shift start date."),
            time: field(Schema.String, "Shift start time in HH:mm format."),
            is_rest_day: field(Schema.Boolean, "Whether it is a rest day."),
            is_public_holiday: field(Schema.Boolean, "Whether it is a public holiday."),
          }),
          "Start.",
        ),
        breaks: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                end: field(Schema.optionalKey(Json), "End."),
                start: field(Schema.optionalKey(Json), "Start."),
                is_paid: field(Optional(Schema.Boolean), "Whether the break is paid."),
              }),
            ),
          ),
          "Breaks.",
        ),
        approval_date: field(
          Optional(Schema.String),
          "Approval date for the shift, in ISO format.",
        ),
      }),
    ),
    "Meta.",
  ),
  summary: field(
    Optional(
      Schema.Struct({
        time_unit: field(
          Optional(Schema.String),
          "Unit of time for the shift (DAY, HOUR, MONTH, WEEK): `DAY`, `HOUR`, `MONTH`, `WEEK`.",
        ),
        time_amount: field(Optional(Schema.Finite), "Amount of time for the shift."),
        total_break_hours: field(Optional(Schema.Finite), "Total break duration in hours."),
        payable_break_hours: field(Optional(Schema.Finite), "Break hours that are payable."),
        total_payable_hours: field(
          Optional(Schema.Finite),
          "Total payable working hours after break deductions.",
        ),
        shift_duration_hours: field(
          Optional(Schema.Finite),
          "Total duration of the shift in hours.",
        ),
        shift_rate_external_id: field(
          Schema.String,
          "External ID of the shift rate associated with this shift.",
        ),
      }),
    ),
    "Summary.",
  ),
  created_at: field(Timestamp, "Date when the shift was created."),
  shift_type: field(
    Schema.String,
    "Type of the shift: `REGULAR`, `CORRECTION_ABSOLUTE`, `CORRECTION_DELTA`, `TIME_OFF_QUALIFYING`.",
  ),
  updated_at: field(Timestamp, "Date when the shift was last updated."),
  contract_id: field(Schema.String, "Associated contract ID for the shift."),
  description: field(Schema.String, "Description of the shift."),
  external_id: field(
    Schema.String,
    "ID specified by the client for uniquely identifying the shift.",
  ),
  date_of_work: field(Schema.String, "Date when the shift takes place, in YYYY-MM-DD format."),
  payroll_cycle_ref: field(
    Optional(
      Schema.Struct({
        date: field(Timestamp, "Date in ISO."),
      }),
    ),
    "Payroll cycle reference.",
  ),
  shift_reference_id: field(
    Optional(Schema.String),
    "External ID of the original shift this one references (set on correction shifts).",
  ),
};

export const ShiftSchema = Schema.Struct({ ...ShiftFields, readTime })
  .annotate({ description: "Shifts worked, as sent to Deel for payroll." })
  .pipe(Iceberg.identifier("external_id"));

export const ShiftRateFields = {
  name: field(Schema.String, "Name of the shift rate policy."),
  type: field(
    Optional(Schema.String),
    "Type of the shift rate: `MULTIPLIER_PERCENTAGE`, `PER_HOUR_FLAT_RATE`, `PER_UNIT_FLAT_RATE`.",
  ),
  value: field(
    Optional(Schema.Finite),
    "Value of the shift rate (supports up to 2 decimal places).",
  ),
  created_at: field(Timestamp, "Date when the shift rate was created."),
  updated_at: field(Timestamp, "Date when the shift rate was last updated."),
  external_id: field(
    Schema.String,
    "ID specified by the client for uniquely identifying shift rate across organization.",
  ),
};

export const ShiftRateSchema = Schema.Struct({ ...ShiftRateFields, readAt })
  .annotate({ description: "Pay rates for shifts." })
  .pipe(Iceberg.identifier("external_id"));

export const TimeOffPolicyAssignmentFields = {
  key: field(
    Schema.String,
    "Policy ID and HRIS profile ID (or email, when there is none), joined by `:`.",
  ),
  policy_id: field(Schema.String, "Policy in `time_off_policies`."),
  name: field(Schema.String, "Full name of the assigned worker."),
  email: field(Schema.String, "Personal email address of the assigned worker."),
  state: field(
    Optional(Schema.String),
    "State or region code of the assigned worker's employment, if applicable.",
  ),
  country: field(
    Schema.NullOr(Schema.String),
    "ISO 3166-1 alpha-2 country code of the assigned worker's employment.",
  ),
  work_email: field(Optional(Schema.String), "Work email address of the assigned worker, if set."),
  worker_type: field(
    Schema.String,
    "Type of worker relationship the assigned profile has with the organization.",
  ),
  hris_profile_id: field(Schema.NullOr(Schema.String), "HRIS profile UID of the assigned worker."),
};

export const TimeOffPolicyAssignmentSchema = Schema.Struct({
  ...TimeOffPolicyAssignmentFields,
  readAt,
})
  .annotate({ description: "Workers each time-off policy covers." })
  .pipe(Iceberg.identifier("key"));
