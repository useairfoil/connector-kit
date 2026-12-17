import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { Base, field, Money, Optional, readAt } from "./shared";

const HeadcountCompensation = Schema.Struct({
  base_pay: field(Optional(Money), "Yearly base pay."),
  bonus: field(Optional(Money), "Yearly bonus."),
  commission: field(Optional(Money), "Yearly on-target commission."),
  tax_and_benefits: field(Optional(Money), "Yearly taxes and benefits."),
  total_cash: field(Optional(Money), "Yearly total cash."),
  total_equity: field(Optional(Money), "Yearly total equity."),
});

export const HeadcountPositionFields = {
  ...Base,
  actual_compensation: field(
    Optional(HeadcountCompensation),
    "Compensation data synched from worker compensation",
  ),
  backfill_for_id: field(
    Optional(Schema.String),
    "ID of the worker for whom this headcount position was requested as a backfill",
  ),
  comp_band_compensation: field(
    Optional(HeadcountCompensation),
    "Compensation data defined through comp band",
  ),
  current_start_date: field(
    Optional(Schema.String),
    "Most recent start date estimate or the actual hire date if already filled",
  ),
  department_id: field(Optional(Schema.String), "ID for the department the headcount belongs to"),
  employment_type_id: field(
    Optional(Schema.String),
    "ID for the employment type the headcount is assigned to",
  ),
  end_date: field(Optional(Schema.String), "Targeted end date for the headcount"),
  headcount_owner_id: field(Optional(Schema.String), "ID for the headcount owner"),
  in_budget: field(Optional(Schema.Boolean), "Whether the headcount position is in budget"),
  job_function_id: field(
    Optional(Schema.String),
    "ID for the job function the headcount is assigned to",
  ),
  job_requisition_id: field(
    Optional(Schema.String),
    "ID for the job requisition the headcount is associated with",
  ),
  level_id: field(Optional(Schema.String), "ID for the level the headcount is assigned to"),
  location_factor_id: field(
    Optional(Schema.String),
    "ID for the location factor the headcount is assigned to",
  ),
  notes: field(Optional(Schema.String), "Headcount notes"),
  position_id: field(Optional(Schema.String), "Position name for the headcount, for ex PID100037"),
  position_sub_type: field(
    Optional(Schema.String),
    "Detail of the type, such as `NEW`, `BACKFILL`, `FORECASTED_ATTRITION`, `OFFER_ACCEPTED`, `TERMINATED` or `TRANSFERRED`.",
  ),
  position_type: field(
    Optional(Schema.String),
    "`OPEN_HEADCOUNT`, `FUTURE_START`, `ACTIVE` or `CLOSED`.",
  ),
  priority_id: field(Optional(Schema.String), "ID for the headcount priority"),
  recruiter_id: field(
    Optional(Schema.String),
    "ID for the recruiter working on filling the position",
  ),
  target_start_date: field(
    Optional(Schema.String),
    "The estimated start date when the position was first created",
  ),
  teams_id: field(
    Optional(Schema.Array(Schema.String)),
    "IDs for the teams the headcount belongs to",
  ),
  title: field(Optional(Schema.String), "Job title. Once filled, it follows the worker's title."),
  work_location_id: field(
    Optional(Schema.String),
    "ID for the work location the headcount is assigned to",
  ),
  worker_id: field(Optional(Schema.String), "ID for the worker hired into the headcount"),
};

export const HeadcountPositionSchema = Schema.Struct({ ...HeadcountPositionFields, readAt })
  .annotate({ description: "Planned and filled headcount positions." })
  .pipe(Iceberg.identifier("id"));

export const HeadcountPriorityFields = {
  ...Base,
  name: field(Optional(Schema.String), "Display name of the headcount priority"),
};

export const HeadcountPrioritySchema = Schema.Struct({ ...HeadcountPriorityFields, readAt })
  .annotate({ description: "Headcount priorities." })
  .pipe(Iceberg.identifier("id"));

export const JobRequisitionFields = {
  ...Base,
  name: field(Optional(Schema.String), "Job requisition name"),
  status: field(Optional(Schema.String), "Job requisition status"),
  requisition_id: field(
    Optional(Schema.String),
    "Customer-defined job requisition identifier; null when the company has not set one",
  ),
};

export const JobRequisitionSchema = Schema.Struct(JobRequisitionFields)
  .annotate({ description: "Job requisitions." })
  .pipe(Iceberg.identifier("id"));

export const CandidateFields = {
  ...Base,
  email: field(Optional(Schema.String), "Candidate email"),
  first_name: field(Optional(Schema.String), "Candidate first name"),
  last_name: field(Optional(Schema.String), "Candidate last name"),
  phone_number: field(Optional(Schema.String), "Candidate phone number"),
  timezone: field(Optional(Schema.String), "Candidate timezone"),
};

export const CandidateSchema = Schema.Struct(CandidateFields)
  .annotate({ description: "Candidates." })
  .pipe(Iceberg.identifier("id"));

export const CandidateApplicationFields = {
  ...Base,
  applied_at: field(Optional(Schema.String), "Application creation date"),
  candidate_id: field(Optional(Schema.String), "Candidate ID. Null when the token can't see it."),
  job_id: field(Optional(Schema.String), "Job requisition ID."),
  stage: field(Optional(Schema.String), "Application stage"),
  status: field(Optional(Schema.String), "Application status"),
  url: field(Optional(Schema.String), "Application url"),
};

export const CandidateApplicationSchema = Schema.Struct(CandidateApplicationFields)
  .annotate({ description: "Candidate applications to job requisitions." })
  .pipe(Iceberg.identifier("id"));
