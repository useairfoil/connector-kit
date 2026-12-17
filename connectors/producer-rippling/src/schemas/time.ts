import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { Base, field, Json, Num, Optional, readAt } from "./shared";

const PayPeriod = Schema.Struct({
  pay_schedule_id: field(Optional(Schema.String), "Pay schedule ID."),
  start_date: field(Optional(Schema.String), "First day of the pay period."),
  end_date: field(Optional(Schema.String), "Last day of the pay period."),
});

const Shift = Schema.Struct({
  start_time: field(Optional(Schema.String), "Start of the shift."),
  end_time: field(Optional(Schema.String), "End of the shift."),
  notes: field(Optional(Schema.String), "Notes on the shift."),
  shift_breaks: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          type: field(Optional(Schema.String), "Break type."),
          start_time: field(Optional(Schema.String), "Start of the break."),
          end_time: field(Optional(Schema.String), "End of the break."),
          duration_minutes: field(Optional(Num), "Length in minutes."),
        }),
      ),
    ),
    "Breaks in the shift.",
  ),
  shift_segments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          start_time: field(Optional(Schema.String), "Start of the segment."),
          end_time: field(Optional(Schema.String), "End of the segment."),
          duration_minutes: field(Optional(Num), "Length in minutes."),
          job_codes_id: field(Optional(Schema.Array(Schema.String)), "Job codes of the segment."),
        }),
      ),
    ),
    "Parts of the shift, by job code.",
  ),
});

export const LeaveTypeFields = {
  ...Base,
  is_managed_by_external_system: field(
    Optional(Schema.Boolean),
    "Whether the leave is managed by an external system.",
  ),
  is_paid: field(Optional(Schema.Boolean), "Whether the leave is paid."),
  name: field(Optional(Schema.String), "The name of the leave type."),
  type: field(Optional(Schema.String), "The type of leave."),
  description: field(Optional(Schema.String), "The description of the leave type."),
};

export const LeaveTypeSchema = Schema.Struct({ ...LeaveTypeFields, readAt })
  .annotate({ description: "Leave types, such as vacation or sick leave." })
  .pipe(Iceberg.identifier("id"));

export const BreakPolicyFields = {
  ...Base,
  name: field(Optional(Schema.String), "Policy name."),
  country_code: field(
    Optional(Schema.String),
    "ISO 3166-1 alpha-2 country code the policy applies to (e.g. 'US', 'CA', 'GB').",
  ),
  is_default: field(
    Optional(Schema.Boolean),
    "Whether this is a system-seeded default policy (true) or a custom policy created by an admin (false).",
  ),
};

export const BreakPolicySchema = Schema.Struct({ ...BreakPolicyFields, readAt })
  .annotate({ description: "Break policies." })
  .pipe(Iceberg.identifier("id"));

export const BreakTypeFields = {
  ...Base,
  name: field(Optional(Schema.String), "The display name of the break type."),
  break_category: field(
    Optional(Schema.String),
    "The break category. One of: MEAL, REST, or OTHER.",
  ),
  is_paid: field(
    Optional(Schema.Boolean),
    "Whether this is a paid break (true) or unpaid (false).",
  ),
  policy_id: field(
    Optional(Schema.String),
    "The ID of the break policy this break type belongs to.",
  ),
};

export const BreakTypeSchema = Schema.Struct({ ...BreakTypeFields, readAt })
  .annotate({ description: "Break types, by break policy." })
  .pipe(Iceberg.identifier("id"));

export const ScheduleFields = {
  ...Base,
  can_edit: field(Optional(Schema.Boolean), "Whether the requesting role can edit the schedule."),
  managers_id: field(
    Optional(Schema.Array(Schema.String)),
    "The IDs of the managers of the schedule.",
  ),
  members_id: field(
    Optional(Schema.Array(Schema.String)),
    "The IDs of the members of the schedule.",
  ),
  name: field(Optional(Schema.String), "The name of the schedule."),
  observers_id: field(
    Optional(Schema.Array(Schema.String)),
    "The IDs of the observers of the schedule.",
  ),
  settings: field(
    Optional(
      Schema.Struct({
        timezone: field(Optional(Schema.String), "Time zone, such as `America/New_York`."),
      }),
    ),
    "The settings of the schedule.",
  ),
};

export const ScheduleSchema = Schema.Struct({ ...ScheduleFields, readAt })
  .annotate({ description: "Shift schedules." })
  .pipe(Iceberg.identifier("id"));

export const ShiftInputFields = {
  ...Base,
  country_code: field(
    Optional(Schema.String),
    "Two letter string designating country code which the shift input is associated.",
  ),
  name: field(Optional(Schema.String), "Name of the shift unit."),
  prompt: field(Optional(Schema.String), "Prompt for the shift unit."),
  type: field(Optional(Schema.String), "Type of shift unit."),
  creator_id: field(Optional(Schema.String), "The creator id associated with the shift input."),
  managed_by: field(Optional(Schema.String), "The party that manages this shift input"),
};

export const ShiftInputSchema = Schema.Struct({ ...ShiftInputFields, readAt })
  .annotate({ description: "Questions workers answer on a shift." })
  .pipe(Iceberg.identifier("id"));

export const KioskBadgeFields = {
  ...Base,
  badge_id: field(
    Optional(Schema.String),
    "The ID associated with the badge. Not to be confused with the record's ID.",
  ),
  is_enabled: field(Optional(Schema.Boolean), "Whether this badge can be used with the Kiosk app."),
  worker_id: field(Optional(Schema.String), "The ID of the worker associated with the badge."),
  worker_number: field(
    Optional(Num),
    "The employee number of the worker associated with the badge.",
  ),
};

export const KioskBadgeSchema = Schema.Struct({ ...KioskBadgeFields, readAt })
  .annotate({ description: "Badges workers use on time kiosks." })
  .pipe(Iceberg.identifier("id"));

export const LeaveRequestFields = {
  ...Base,
  end_date: field(Optional(Schema.String), "The end date of the leave request."),
  start_date: field(Optional(Schema.String), "The start date of the leave request."),
  status: field(Optional(Schema.String), "The status of the leave request."),
  worker_id: field(
    Optional(Schema.String),
    "The ID of the worker associated with the leave request.",
  ),
  comments: field(Optional(Schema.String), "The comments associated with the leave request."),
  days_take_off: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          date: field(Optional(Schema.String), "The date of the day off."),
          number_of_minutes_taken_off: field(
            Optional(Num),
            "The number of minutes taken off for the day.",
          ),
        }),
      ),
    ),
    "The specific dates taken off and the amount of time taken off for each one.",
  ),
  end_time: field(Optional(Schema.String), "The end time of the leave request."),
  is_managed_by_external_system: field(
    Optional(Schema.Boolean),
    "Whether the leave request is managed by an external system.",
  ),
  leave_event_id: field(
    Optional(Schema.String),
    "The ID of the leave event associated with the leave request, if any.",
  ),
  leave_policy_id: field(
    Optional(Schema.String),
    "The ID of the leave policy associated with the leave request, either leave_policy_id or leave_type_id must be provided.",
  ),
  leave_type_id: field(
    Optional(Schema.String),
    "The ID of the leave type associated with the leave request, either leave_policy_id or leave_type_id must be provided.",
  ),
  number_of_minutes_requested: field(
    Optional(Num),
    "The number of minutes requested for the leave request.",
  ),
  reason_for_leave: field(Optional(Schema.String), "The reason for the leave request."),
  requester_id: field(
    Optional(Schema.String),
    "The ID of the worker who requested the leave request.",
  ),
  reviewed_at: field(
    Optional(Schema.String),
    "The timestamp of when the leave request was reviewed.",
  ),
  reviewer_id: field(
    Optional(Schema.String),
    "The ID of the worker who reviewed the leave request.",
  ),
  start_time: field(Optional(Schema.String), "The start time of the leave request."),
};

export const LeaveRequestSchema = Schema.Struct(LeaveRequestFields)
  .annotate({ description: "Leave requests." })
  .pipe(Iceberg.identifier("id"));

export const LeaveBalanceFields = {
  ...Base,
  worker_id: field(
    Optional(Schema.String),
    "The ID of the worker associated with the leave balance.",
  ),
  balance_excluding_future_requests: field(
    Optional(Num),
    "The worker's leave balance excluding future leave requests. If the leave balance is unlimited, this field will be null.",
  ),
  balance_excluding_future_requests_in_days: field(
    Optional(Num),
    "Balance in days, not counting future requests. Null if unlimited.",
  ),
  balance_including_future_requests: field(
    Optional(Num),
    "The worker's leave balance including future leave requests. If the leave balance is unlimited, this field will be null.",
  ),
  balance_including_future_requests_in_days: field(
    Optional(Num),
    "Balance in days, counting future requests. Null if unlimited.",
  ),
  is_balance_unlimited: field(
    Optional(Schema.Boolean),
    "Indicates if the leave balance is unlimited.",
  ),
  leave_type_id: field(
    Optional(Schema.String),
    "The ID of the leave type associated with the leave balance.",
  ),
};

export const LeaveBalanceSchema = Schema.Struct(LeaveBalanceFields)
  .annotate({ description: "Each worker's leave balance, by leave type." })
  .pipe(Iceberg.identifier("id"));

export const LeaveAccrualFields = {
  ...Base,
  accrual_date: field(Optional(Schema.String), "The date when this accrual becomes effective"),
  grantor_id: field(
    Optional(Schema.String),
    "The ID of the worker who granted this accrual. This is typically the Time Off admin.",
  ),
  leave_type_id: field(
    Optional(Schema.String),
    "The company leave type ID associated with this accrual",
  ),
  worker_id: field(Optional(Schema.String), "The ID of the worker for whom the accrual is for"),
  accrual_type: field(Optional(Schema.String), "The type of accrual"),
  comment: field(
    Optional(Schema.String),
    "The comment for this accrual. This is required if the leave policy requires a comment on accruals.",
  ),
  expiration_date: field(
    Optional(Schema.String),
    "The date when this accrual expires (if applicable)",
  ),
  monetary_amount_accrued: field(
    Optional(Num),
    "The monetary value of this accrual (for policies with monetary tracking)",
  ),
  num_days: field(
    Optional(Num),
    "The number of days accrued. It can be negative for deductions. This is applicable if the policy tracks in days.",
  ),
  num_hours: field(
    Optional(Num),
    "The number of hours accrued. It can be negative for deductions. This is applicable if the policy tracks in hours.",
  ),
};

export const LeaveAccrualSchema = Schema.Struct(LeaveAccrualFields)
  .annotate({ description: "Leave accrued or taken off a balance." })
  .pipe(Iceberg.identifier("id"));

export const TimeCardFields = {
  ...Base,
  worker_id: field(Optional(Schema.String), "The ID of the worker associated with the time card."),
  pay_period: field(Optional(PayPeriod), "The pay period associated with the time card."),
  summary: field(
    Optional(
      Schema.Struct({
        approved_hours: field(Optional(Num), "The approved hours for the pay period."),
        double_overtime_hours: field(
          Optional(Num),
          "The total number of doubletime hours worked during the pay period.",
        ),
        earnings: field(Optional(Num), "The earnings for the pay period."),
        hours_worked_by_job_code: field(
          Optional(
            Schema.Array(
              Schema.Struct({
                hours_worked: field(Optional(Num), "The total hours worked for the job codes."),
                job_codes_id: field(
                  Optional(Schema.Array(Schema.String)),
                  "List of job code ids that this summary is tracking hours for.",
                ),
              }),
            ),
          ),
          "The amount of hours worked for each job code for the pay period.",
        ),
        overtime_hours: field(
          Optional(Num),
          "The total number of overtime hours worked during the pay period.",
        ),
        paid_hours: field(Optional(Num), "The paid hours for the pay period."),
        premiums: field(Optional(Num), "The premiums for the pay period."),
        regular_hours: field(
          Optional(Num),
          "The total number of regular hours worked during the pay period.",
        ),
        total_holiday_hours: field(Optional(Num), "The total holiday hours for the pay period."),
        total_hours: field(Optional(Num), "The total hours for the pay period."),
        total_paid_time_off_hours: field(
          Optional(Num),
          "The total paid time off hours for the pay period.",
        ),
        total_unpaid_time_off_hours: field(
          Optional(Num),
          "The total unpaid time off hours for the pay period.",
        ),
        unpaid_break_hours_by_entry: field(
          Optional(Num),
          "The map of time entry to unpaidBreakHours in seconds",
        ),
      }),
    ),
    "The summary of the time card.",
  ),
};

export const TimeCardSchema = Schema.Struct(TimeCardFields)
  .annotate({ description: "Time cards, one per worker and pay period." })
  .pipe(Iceberg.identifier("id"));

export const ShiftAssignmentFields = {
  ...Base,
  is_published: field(
    Optional(Schema.Boolean),
    "Whether the shift assignment is published. If true, the published_version will be the same as the shift_data",
  ),
  schedule_id: field(Optional(Schema.String), "The ID of the schedule"),
  shift_data: field(Optional(Shift), "The data of the shift"),
  worker_id: field(
    Optional(Schema.String),
    "The ID of the worker. Empty string '' to unassign if shift is from an open/empty shift.",
  ),
  can_edit: field(Optional(Schema.Boolean), "Whether the shift assignment can be edited"),
  custom_fields: field(Schema.optionalKey(Json), "Custom fields for the shift assignment"),
  published_version: field(
    Optional(Shift),
    "Published shift. When `is_published` is false, `shift_data` is newer.",
  ),
};

export const ShiftAssignmentSchema = Schema.Struct(ShiftAssignmentFields)
  .annotate({ description: "Shifts assigned to workers." })
  .pipe(Iceberg.identifier("id"));

export const UnassignedShiftFields = {
  ...Base,
  is_published: field(Optional(Schema.Boolean), "Whether the shift is published"),
  schedule_id: field(Optional(Schema.String), "The ID of the schedule"),
  shift_data: field(Optional(Shift), "The data of the shift"),
  target_count: field(Optional(Num), "The target count of the shift"),
  assigned_count: field(Optional(Num), "The number of assigned shifts"),
  assigned_shift_ids: field(
    Optional(Schema.Array(Schema.String)),
    "The IDs of the assigned shifts that are part of this unassigned shift",
  ),
  custom_fields: field(Schema.optionalKey(Json), "Custom fields for the unassigned shift"),
  open_shift_config: field(
    Schema.optionalKey(Json),
    "Open shift settings, as JSON. Null for an empty shift.",
  ),
  published_version: field(Optional(Shift), "The published version of the shift"),
};

export const UnassignedShiftSchema = Schema.Struct(UnassignedShiftFields)
  .annotate({ description: "Open and empty shifts that no worker holds yet." })
  .pipe(Iceberg.identifier("id"));

export const TimeEntryFields = {
  ...Base,
  worker_id: field(Optional(Schema.String), "The ID of the worker associated with the time entry."),
  breaks: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          break_type_id: field(Optional(Schema.String), "The ID of the break type."),
          end_time: field(Optional(Schema.String), "The end time of the break."),
          original_end_time: field(Optional(Schema.String), "End time before rounding."),
          original_start_time: field(Optional(Schema.String), "Start time before rounding."),
          start_time: field(Optional(Schema.String), "The start time of the break."),
        }),
      ),
    ),
    "The breaks taken during the time entry.",
  ),
  comments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          author_id: field(
            Optional(Schema.String),
            "The ID of the worker who made of the comment.",
          ),
          created_at: field(Optional(Schema.String), "The time the comment was created."),
          text: field(Optional(Schema.String), "The text of the comment."),
        }),
      ),
    ),
    "The comments associated with the time entry.",
  ),
  create_extra_hours_run: field(
    Optional(Schema.Boolean),
    "Whether the time entry should create an extra hours run.",
  ),
  end_time: field(Optional(Schema.String), "The end time of the time entry."),
  idempotency_key: field(
    Optional(Schema.String),
    "The unique key of the time entry in an outside system. If set, no other time entry with the same key can be created.",
  ),
  job_shifts: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          end_time: field(Optional(Schema.String), "The end time of the job shift."),
          is_hours_only_input: field(
            Optional(Schema.Boolean),
            "Whether the job shift was entered as a duration in hours table",
          ),
          job_codes_id: field(
            Optional(Schema.Array(Schema.String)),
            "The IDs of the job codes associated with the job shift.",
          ),
          original_end_time: field(Optional(Schema.String), "End time before rounding."),
          original_start_time: field(Optional(Schema.String), "Start time before rounding."),
          start_time: field(Optional(Schema.String), "The start time of the job shift."),
        }),
      ),
    ),
    "The job shifts worked during the time entry.",
  ),
  pay_period: field(Optional(PayPeriod), "The pay period associated with the time card."),
  piece_rate_premiums: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(Optional(Schema.String), "The piece rate name."),
          premium_rate: field(Optional(Num), "The pay rate for this piece rate premium."),
          premium_units: field(Optional(Num), "The total units produced at the premium rate."),
        }),
      ),
    ),
    "The piece-rate premiums earned during the time entry.",
  ),
  premiums: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          name: field(Optional(Schema.String), "The pay rate name"),
          premium_hours: field(Optional(Num), "The total hours worked for at the premium rate."),
          premium_rate: field(Optional(Num), "The pay rate for this premium."),
        }),
      ),
    ),
    "The premiums earned during the time entry.",
  ),
  segments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          break_type_id: field(Optional(Schema.String), "The ID of the break type."),
          display_name: field(
            Optional(Schema.String),
            "Name of the final earning for the segment.",
          ),
          end_time: field(Optional(Schema.String), "The end time of the segment."),
          job_codes_id: field(
            Optional(Schema.Array(Schema.String)),
            "The IDs of the job codes associated with the segment.",
          ),
          ot_multiplier: field(Optional(Num), "The multiplier for overtime hours in this segment."),
          pay_rate: field(Optional(Num), "The pay rate for this segment."),
          start_time: field(Optional(Schema.String), "The start time of the segment."),
        }),
      ),
    ),
    "The pay rates for each segment of the time entry.",
  ),
  shift_input_values: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          shift_input_id: field(Optional(Schema.String), "The id of the relevant shift input"),
          value: field(Schema.optionalKey(Json), "The value of the shift input."),
          author_id: field(
            Optional(Schema.String),
            "The id of the role that last added/updated this input.",
          ),
        }),
      ),
    ),
    "Arbitrary shift inputs collected on the time entry",
  ),
  start_time: field(Optional(Schema.String), "The start time of the time entry."),
  status: field(Optional(Schema.String), "The status of the time entry."),
  tags: field(Optional(Schema.Array(Schema.String)), "The tags associated with the time entry."),
  time_card_id: field(
    Optional(Schema.String),
    "The ID of the time card associated with the time entry.",
  ),
  time_entry_summary: field(
    Optional(
      Schema.Struct({
        double_over_time_hours: field(
          Optional(Num),
          "The number of double overtime hours worked during this time entry.",
        ),
        duration: field(Optional(Num), "The duration of the time entry."),
        over_time_hours: field(
          Optional(Num),
          "The number of overtime hours worked during this time entry.",
        ),
        regular_hours: field(
          Optional(Num),
          "The number of regular hours worked during this time entry.",
        ),
      }),
    ),
    "A summary of the time entry.",
  ),
};

export const TimeEntrySchema = Schema.Struct(TimeEntryFields)
  .annotate({ description: "Time entries, with breaks, job shifts and pay segments." })
  .pipe(Iceberg.identifier("id"));
