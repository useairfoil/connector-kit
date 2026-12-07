import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Optional, readAt, Timestamp } from "./shared";

export const AtsJobFields = {
  id: field(Schema.String, "ID."),
  title: field(Optional(Schema.String), "Job title."),
  status: field(
    Optional(Schema.String),
    "Job status: `OPEN`, `PAUSED`, `CLOSED`, `DRAFT`, `WAITING_FOR_APPROVAL`, `APPROVED`, `NOT_APPROVED`, `ARCHIVED`.",
  ),
  closed_at: field(Optional(Timestamp), "When the job was closed."),
  job_teams: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          team: field(
            Schema.Struct({
              id: field(Schema.String, "ID."),
              name: field(Schema.String, "Team name."),
            }),
            "Team.",
          ),
        }),
      ),
    ),
    "Teams associated with the job.",
  ),
  opened_at: field(Optional(Timestamp), "When the job was first opened."),
  created_at: field(Optional(Timestamp), "Time the job was created."),
  updated_at: field(Timestamp, "Time the job was last updated."),
  job_locations: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          location: field(
            Schema.Struct({
              id: field(Schema.String, "ID."),
              name: field(Schema.String, "Location name."),
            }),
            "Location.",
          ),
        }),
      ),
    ),
    "Locations associated with the job.",
  ),
  hiring_members: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          hris_organization_user_id: field(
            Optional(Schema.String),
            "ID of the HRIS organization user.",
          ),
        }),
      ),
    ),
    "Hiring members associated with the job.",
  ),
  is_confidential: field(Optional(Schema.Boolean), "Whether the job is confidential."),
  job_departments: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          department: field(
            Schema.NullOr(
              Schema.Struct({
                id: field(Schema.String, "ID."),
                name: field(Schema.String, "Department name."),
              }),
            ),
            "Department.",
          ),
        }),
      ),
    ),
    "Departments associated with the job.",
  ),
  approval_rule_id: field(Optional(Schema.String), "ID."),
  applications_count: field(Optional(Schema.Int), "Number of applications for the job."),
  active_pause_period: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        paused_at: field(Timestamp, "When the job was paused."),
      }),
    ),
    "Pause currently in effect.",
  ),
  approval_request_id: field(Optional(Schema.String), "ID."),
  current_compensation: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        job_id: field(Optional(Schema.String), "Job ID associated with the compensation."),
        max_amount: field(Optional(Schema.Finite), "Maximum compensation amount."),
        min_amount: field(Optional(Schema.Finite), "Minimum compensation amount."),
        period_slug: field(
          Optional(Schema.String),
          "Compensation period: `ANNUALLY`, `MONTHLY`, `SEMIMONTHLY`, `BIWEEKLY`, `WEEKLY`, `DAILY`, `HOURLY`.",
        ),
        currency_iso_code: field(Optional(Schema.String), "ISO code of the currency."),
      }),
    ),
    "Current compensation.",
  ),
  job_employment_types: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          employment_type: field(
            Schema.Struct({
              id: field(Schema.String, "ID."),
              name: field(Schema.String, "Employment type name."),
            }),
            "Employment type.",
          ),
        }),
      ),
    ),
    "Employment types associated with the job.",
  ),
  richtext_description: field(Optional(Schema.String), "Rich text description of the job."),
  interview_plan_stages: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          name: field(Optional(Schema.String), "Interview plan stage name."),
          position_number: field(
            Optional(Schema.Int),
            "Position number of the stage in the interview plan.",
          ),
          default_type_slug: field(
            Optional(Schema.String),
            "Default type slug of the interview plan stage.",
          ),
          interview_plan_id: field(
            Optional(Schema.String),
            "Interview plan ID associated with this stage.",
          ),
          category_type_slug: field(
            Optional(Schema.String),
            "Category type of the interview plan stage: `LEAD`, `ACTIVE`, `COMPLETED`.",
          ),
        }),
      ),
    ),
    "Interview plan stages.",
  ),
  work_arrangement_enum: field(Optional(Schema.String), "Work arrangement of the job."),
  approval_request_stringified: field(Optional(Schema.String), "Stringified approval request."),
  created_by_hris_organization_user_id: field(Optional(Schema.String), "ID."),
  hiring_member_job_permissions_by_type_slug: field(
    Optional(
      Schema.Struct({
        hiring_team: field(Optional(Schema.String), "Hiring team permissions."),
        job_posting: field(Optional(Schema.String), "Job posting permissions."),
        compensation: field(Optional(Schema.String), "Compensation permissions."),
        interview_plan: field(Optional(Schema.String), "Interview plan permissions."),
        application_form_submission: field(
          Optional(Schema.String),
          "Application form submission permissions.",
        ),
        application_form_submission_sensitive_fields: field(
          Optional(Schema.String),
          "Application form submission sensitive fields permissions.",
        ),
      }),
    ),
    "Hiring member job permissions by type slug.",
  ),
};

export const AtsJobSchema = Schema.Struct({ ...AtsJobFields })
  .annotate({ description: "Jobs in Deel's applicant tracking system." })
  .pipe(Iceberg.identifier("id"));

export const AtsJobPostingFields = {
  id: field(Schema.String, "ID."),
  job: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      job_teams: field(
        Optional(
          Schema.Array(
            Schema.Struct({
              id: field(Schema.String, "ID."),
              team: field(Schema.optionalKey(Json), "Details for the team assigned to the job."),
            }),
          ),
        ),
        "Teams associated with the job.",
      ),
      compensation: field(
        Schema.NullOr(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            max_amount: field(Optional(Schema.Finite), "Maximum compensation amount."),
            min_amount: field(Optional(Schema.Finite), "Minimum compensation amount."),
            period_slug: field(
              Schema.NullOr(Schema.String),
              "Pay period that the minimum and maximum amounts are expressed in.",
            ),
            currency_iso_code: field(Schema.String, "Currency ISO code for the compensation."),
          }),
        ),
        "Compensation information for the job.",
      ),
      job_locations: field(
        Schema.Array(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            location: field(
              Schema.optionalKey(Json),
              "Details for the location assigned to the job.",
            ),
          }),
        ),
        "Locations associated with the job.",
      ),
      job_departments: field(
        Optional(
          Schema.Array(
            Schema.Struct({
              id: field(Schema.String, "Job-department association row identifier."),
              department: field(Schema.optionalKey(Json), "Department."),
            }),
          ),
        ),
        "Departments associated with the job.",
      ),
      job_employment_types: field(
        Schema.Array(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            employment_type: field(
              Schema.optionalKey(Json),
              "Details for the employment type assigned to the job.",
            ),
          }),
        ),
        "Employment types associated with the job.",
      ),
      location_compensations: field(
        Schema.Array(
          Schema.Struct({
            max_amount: field(
              Schema.NullOr(Schema.Finite),
              "Maximum compensation amount at this location.",
            ),
            min_amount: field(
              Schema.NullOr(Schema.Finite),
              "Minimum compensation amount at this location.",
            ),
            location_id: field(
              Schema.String,
              "Location the range applies to; matches job_locations[].location.id.",
            ),
            period_slug: field(
              Schema.String,
              "Pay period that the minimum and maximum amounts are expressed in: `ANNUALLY`, `MONTHLY`, `SEMIMONTHLY`, `BIWEEKLY`, `WEEKLY`, `DAILY`, `HOURLY`.",
            ),
            currency_iso_code: field(
              Schema.String,
              "Currency ISO code for the range at this location.",
            ),
          }),
        ),
        "Per-location compensation ranges that replace compensation for the listed locations; every other location uses compensation.",
      ),
    }),
    "Associated job information.",
  ),
  title: field(Schema.String, "Job posting title."),
  job_id: field(Schema.String, "Identifier of the underlying job this posting belongs to."),
  created_at: field(Timestamp, "Creation timestamp."),
  updated_at: field(Timestamp, "Last update timestamp."),
  publications: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        job_board: field(
          Schema.Struct({
            id: field(Schema.String, "ID."),
          }),
          "Job board where the posting is published.",
        ),
        current_state: field(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            created_at: field(Timestamp, "Time the publication was created."),
            created_by: field(Optional(Schema.String), "User who created the publication."),
            state_slug: field(
              Schema.String,
              "Current publication state: `PUBLISHED_BASIC`, `PUBLISHED_PREMIUM`, `UNPUBLISHED`, `EXPIRED`, `IN_PROGRESS`, `FAILED`.",
            ),
            error_message: field(Optional(Schema.String), "Error message if publication failed."),
          }),
          "Current publication state details.",
        ),
        job_location_id: field(
          Schema.NullOr(Schema.String),
          "Job location the publication is pinned to (matches job_locations[].id); null when not pinned to one.",
        ),
      }),
    ),
    "Publication rows for this posting, one per job board integration, with current state.",
  ),
  application_form: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        title: field(Schema.String, "Title of the application form."),
      }),
    ),
    "Application form assigned to the job posting.",
  ),
  richtext_description: field(
    Schema.NullOr(Schema.String),
    "Rich text description of the job posting.",
  ),
  is_compensation_visible: field(
    Schema.Boolean,
    "Whether compensation details are visible to candidates.",
  ),
};

export const AtsJobPostingSchema = Schema.Struct({
  ...AtsJobPostingFields,
  readAt,
})
  .annotate({ description: "Job postings, with where each is published." })
  .pipe(Iceberg.identifier("id"));

export const AtsApplicationFields = {
  id: field(Schema.String, "Application unique identifier."),
  job: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Job unique identifier."),
        title: field(Schema.String, "Job title."),
      }),
    ),
    "Job information for the application.",
  ),
  hired_at: field(
    Optional(Timestamp),
    "Time the application reached the hired stage; null otherwise.",
  ),
  candidate: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Candidate unique identifier."),
        city: field(Optional(Schema.String), "Candidate city."),
        email: field(Schema.String, "Candidate email address."),
        pic_url: field(Schema.NullOr(Schema.String), "Candidate profile picture URL."),
        last_name: field(Schema.String, "Candidate last name."),
        first_name: field(Schema.String, "Candidate first name."),
        country_code: field(
          Optional(Schema.String),
          "Candidate country code (ISO 3166-1 alpha-2).",
        ),
        phone_number: field(
          Schema.NullOr(Schema.String),
          "Candidate phone number (may be empty string or null).",
        ),
        candidate_tags: field(
          Schema.Array(
            Schema.Struct({
              id: field(Schema.String, "Candidate tag unique identifier."),
              tag: field(Schema.optionalKey(Json), "Tag."),
            }),
          ),
          "Tags associated with the candidate.",
        ),
      }),
    ),
    "Candidate information associated with the application.",
  ),
  created_at: field(Timestamp, "Timestamp of when the application was created."),
  numeric_id: field(Schema.Int, "Application numeric identifier."),
  updated_at: field(Timestamp, "Timestamp of when the application was last updated."),
  job_posting: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Job posting unique identifier."),
        title: field(Schema.String, "Job posting title."),
      }),
    ),
    "Job posting information (if application came through a posting).",
  ),
  source_slug: field(Optional(Schema.String), "Source of the application."),
  stage_history: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Identifier of the stage history record."),
          exited_at: field(
            Schema.NullOr(Timestamp),
            "Time the application left this stage; null while the application is still in it.",
          ),
          entered_at: field(Timestamp, "Time the application entered this stage."),
          is_current: field(
            Schema.Boolean,
            "Whether this is the stage the application is currently in.",
          ),
          interview_plan_stage: field(
            Schema.Struct({
              id: field(Schema.String, "Interview plan stage identifier."),
              name: field(Schema.String, "Customer-defined stage name."),
              position_number: field(Schema.Int, "Position of the stage in the interview plan."),
              default_type_slug: field(Schema.NullOr(Schema.String), "System stage type."),
              category_type_slug: field(
                Schema.String,
                "Stage category: lead, active or completed.",
              ),
            }),
            "Interview plan stage this history record refers to.",
          ),
          moved_by_hris_organization_user_id: field(
            Schema.NullOr(Schema.String),
            "HRIS organization user who moved the application into this stage; null for automated moves.",
          ),
        }),
      ),
    ),
    "Chronological stage timeline of the application.",
  ),
  job_employment_type: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Job employment type unique identifier."),
        employment_type: field(
          Schema.Struct({
            id: field(Schema.String, "Employment type unique identifier."),
            name: field(Schema.String, "Employment type name."),
          }),
          "Employment type.",
        ),
      }),
    ),
    "Employment type information for the job.",
  ),
  source_channel_name: field(
    Optional(Schema.String),
    "Where the candidate clicked: the source channel of the source channel the application came through; null when none.",
  ),
  submitter_ip_address: field(
    Optional(Schema.String),
    "IP address of the applicant who submitted the application.",
  ),
  submitter_user_agent: field(
    Optional(Schema.String),
    "User agent of the applicant who submitted the application.",
  ),
  archivation_reason_id: field(
    Optional(Schema.String),
    "Reason the application was archived; null unless archived.",
  ),
  moved_to_current_stage_at: field(
    Timestamp,
    "Timestamp of when the application moved to current stage.",
  ),
  source_channel_medium_slug: field(
    Optional(Schema.String),
    "Kind of placement of the source channel the application came through; null when none.",
  ),
  application_form_submission: field(
    Optional(
      Schema.Struct({
        id: field(Schema.NullOr(Schema.String), "Identifier of the application form submission."),
        answers: field(
          Schema.NullOr(
            Schema.Array(
              Schema.Struct({
                answer: field(Schema.optionalKey(Json), "Answer."),
                question_text: field(Schema.String, "Text of the question."),
                question_type: field(Schema.String, "Type of the question (uppercase)."),
                data_binding_id: field(Schema.String, "Data binding identifier for the question."),
              }),
            ),
          ),
          "Array of parsed form submission answers.",
        ),
      }),
    ),
    "Application form submission data with parsed answers.",
  ),
  source_channel_campaign_slug: field(
    Optional(Schema.String),
    "Hiring campaign of the source channel the application came through; null when none.",
  ),
  application_job_criterias_matchings: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "Job criteria matching unique identifier."),
          is_matched: field(
            Schema.String,
            "Whether the criteria is matched: `MATCHED`, `NOT_MATCHED`, `UNDECIDED`.",
          ),
          description: field(Schema.String, "Job criteria matching description."),
          job_criteria_id: field(Schema.String, "Job criteria unique identifier."),
        }),
      ),
    ),
    "AI-generated job criteria matching results for the application.",
  ),
  created_by_hris_organization_user_id: field(
    Optional(Schema.String),
    "User who created the application.",
  ),
  current_application_interview_plan_stage: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Application interview plan stage unique identifier."),
        application_id: field(Schema.String, "Application unique identifier."),
        interview_plan_stage: field(
          Schema.Struct({
            id: field(Schema.String, "Interview plan stage unique identifier."),
            name: field(Schema.String, "Interview plan stage name."),
            position_number: field(
              Schema.NullOr(Schema.Int),
              "Ordinal position of the stage in its job pipeline.",
            ),
            default_type_slug: field(
              Schema.NullOr(Schema.String),
              "Interview plan stage default type slug.",
            ),
            category_type_slug: field(Schema.String, "Interview plan stage category type."),
          }),
          "Interview plan stage.",
        ),
        interview_plan_stage_id: field(Schema.String, "Interview plan stage unique identifier."),
      }),
    ),
    "Current interview plan stage information for the application.",
  ),
  current_application_interview_plan_stage_id: field(
    Optional(Schema.String),
    "Current interview plan stage unique identifier.",
  ),
  application_form_form_builder_form_submission_id: field(
    Optional(Schema.String),
    "Application form submission unique identifier.",
  ),
};

export const AtsApplicationSchema = Schema.Struct({ ...AtsApplicationFields })
  .annotate({
    description: "Applications of candidates to jobs, with their stage.",
  })
  .pipe(Iceberg.identifier("id"));

export const AtsCandidateFields = {
  id: field(Schema.String, "ID."),
  city: field(Optional(Schema.String), "City the candidate currently lives in."),
  email: field(Schema.String, "Candidate's email address."),
  source: field(Optional(Schema.String), "Source of the candidate."),
  pic_url: field(Optional(Schema.String), "URL of the candidate's profile picture."),
  last_name: field(Schema.String, "Candidate's last name."),
  created_at: field(Timestamp, "Time the candidate was created."),
  first_name: field(Schema.String, "Candidate's first name."),
  numeric_id: field(Schema.Finite, "Numeric identifier for the candidate."),
  updated_at: field(Timestamp, "Time the candidate was last updated."),
  imported_id: field(Optional(Schema.String), "Imported identifier."),
  applications: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          job: field(
            Optional(
              Schema.Struct({
                id: field(Optional(Schema.String), "ID."),
                title: field(Optional(Schema.String), "Job title."),
              }),
            ),
            "Job.",
          ),
          created_at: field(Optional(Timestamp), "Timestamp of when the application was created."),
          current_application_interview_plan_stage: field(
            Optional(
              Schema.Struct({
                id: field(Schema.String, "ID."),
                created_at: field(
                  Timestamp,
                  "Timestamp of when the current application interview plan stage was created.",
                ),
                application_id: field(Schema.String, "ID."),
                interview_plan_stage: field(Schema.optionalKey(Json), "Interview plan stage."),
                interview_plan_stage_id: field(Schema.String, "ID."),
              }),
            ),
            "Current application interview plan stage.",
          ),
        }),
      ),
    ),
    "Applications associated with the candidate.",
  ),
  country_code: field(
    Optional(Schema.String),
    "ISO 3166-1 alpha-2 country the candidate currently lives in.",
  ),
  phone_number: field(Optional(Schema.String), "Candidate's phone number."),
  anonymized_at: field(Optional(Timestamp), "Time the candidate was anonymized."),
  candidate_tags: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          tag: field(
            Optional(
              Schema.Struct({
                id: field(Optional(Schema.String), "ID."),
                label: field(Optional(Schema.String), "Label for the tag."),
              }),
            ),
            "Tag.",
          ),
          tag_id: field(Optional(Schema.String), "ID."),
          candidate_id: field(Optional(Schema.String), "ID."),
        }),
      ),
    ),
    "Tags associated with the candidate.",
  ),
  import_session_id: field(Optional(Schema.String), "Import session identifier."),
  origin_source_slug: field(Optional(Schema.String), "Origin source slug of the candidate."),
  final_archivation_at: field(
    Optional(Timestamp),
    "Timestamp of when the candidate was finally archived.",
  ),
  linkedin_profile_url: field(Optional(Schema.String), "URL of the candidate's LinkedIn profile."),
  total_applications_count: field(
    Optional(Schema.Finite),
    "Total number of applications the candidate has.",
  ),
};

export const AtsCandidateSchema = Schema.Struct({ ...AtsCandidateFields })
  .annotate({ description: "Candidates in the applicant tracking system." })
  .pipe(Iceberg.identifier("id"));

export const AtsInterviewFields = {
  id: field(Schema.String, "ID."),
  ends_at: field(Optional(Timestamp), "ISO 8601 datetime when the interview ends."),
  timezone: field(Optional(Schema.String), "IANA timezone of the interview."),
  starts_at: field(Optional(Timestamp), "ISO 8601 datetime when the interview starts."),
  created_at: field(Timestamp, "ISO 8601 datetime when the interview record was created."),
  updated_at: field(Timestamp, "ISO 8601 datetime when the interview record was last updated."),
  application: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      job: field(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          title: field(Schema.String, "Title of the job position."),
        }),
        "Job linked to the application.",
      ),
      candidate: field(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          email: field(Schema.String, "Email address of the candidate."),
          pic_url: field(Optional(Schema.String), "Profile picture URL of the candidate."),
          last_name: field(Schema.String, "Last name of the candidate."),
          first_name: field(Schema.String, "First name of the candidate."),
        }),
        "Candidate being interviewed.",
      ),
      current_application_interview_plan_stage: field(
        Optional(
          Schema.Struct({
            id: field(Schema.String, "Identifier of the current application stage record."),
            interview_plan_stage: field(
              Schema.NullOr(
                Schema.Struct({
                  id: field(Schema.String, "Interview plan stage identifier."),
                  name: field(Schema.String, "Customer-defined stage name."),
                }),
              ),
              "Current interview plan stage.",
            ),
          }),
        ),
        "Stage the candidate is in now, which may differ from the stage the interview belongs to.",
      ),
    }),
    "Application linked to this interview.",
  ),
  meeting_url: field(Optional(Schema.String), "Video conferencing URL for the interview."),
  status_enum: field(
    Schema.String,
    "Current status of the interview: `SCHEDULE_NEEDED`, `LINK_SENT`, `SLOT_REQUEST_SENT`, `SLOTS_SUBMITTED`, `SCHEDULED`, `RESCHEDULE_REQUESTED`, `CANCELLED`, `COMPLETED`.",
  ),
  cancelled_at: field(
    Optional(Timestamp),
    "ISO 8601 datetime when the interview was cancelled; null unless cancelled.",
  ),
  has_happened: field(
    Optional(Schema.Boolean),
    "True when the interview took place: status SCHEDULED or COMPLETED and the meeting end (or start, when no end is recorded) is in the past.",
  ),
  is_manually_logged: field(
    Optional(Schema.Boolean),
    "True when the interview was logged by hand instead of booked; it has no booking link to send.",
  ),
  cancellation_reason: field(
    Optional(Schema.String),
    "Free-text cancellation reason; null unless cancelled.",
  ),
  application_activity: field(
    Schema.Struct({
      interview_title: field(Optional(Schema.String), "Title of the interview stage."),
      length_in_minutes: field(Optional(Schema.Int), "Planned interview duration in minutes."),
      interviewer_pool_id: field(
        Optional(Schema.String),
        "Interviewer pool the interviewer is picked from when the assignment type is POOL; null otherwise.",
      ),
      interviewer_assignment_type: field(
        Optional(Schema.String),
        "How interviewers are assigned: FIXED (the listed interviewers), ROUND_ROBIN or POOL; null when the interview has no scheduling settings.",
      ),
      booking_link_email_template_id: field(
        Optional(Schema.String),
        "Email template the booking link is sent with when no other template is chosen (see GET /rest/ats/email-templates); null when none is configured.",
      ),
      is_interview_slot_request_enabled: field(
        Optional(Schema.Boolean),
        "True when the candidate is asked to propose times instead of booking a slot directly; null when the interview has no scheduling settings.",
      ),
      application_activity_participations: field(
        Optional(
          Schema.Array(
            Schema.Struct({
              id: field(Schema.String, "ID."),
              application_activity_feedbacks: field(
                Optional(Schema.Array(Json)),
                "Feedback entries submitted by this participant for the interview.",
              ),
              participant_hris_organization_user_id: field(
                Schema.String,
                "HRIS organization user ID of the interviewer.",
              ),
              participant_hris_organization_user_profile: field(
                Schema.optionalKey(Json),
                "Participant hris organization user profile.",
              ),
            }),
          ),
        ),
        "List of interviewers participating in this interview.",
      ),
    }),
    "Interview activity details including configuration and participants.",
  ),
  interview_plan_stage: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Interview plan stage identifier."),
        name: field(Schema.String, "Customer-defined stage name."),
        position_number: field(Schema.Int, "Position of the stage in the interview plan."),
        default_type_slug: field(Schema.NullOr(Schema.String), "System stage type."),
        category_type_slug: field(Schema.String, "Stage category: lead, active or completed."),
      }),
    ),
    "Interview plan stage the interview belongs to, independent of the candidate's current stage.",
  ),
  cancellation_reason_id: field(
    Optional(Schema.String),
    "Cancellation reason ID (see GET /rest/ats/reasons with reason_group_slug=INTERVIEW_CANCELLATION); null unless cancelled.",
  ),
  application_activity_id: field(
    Schema.String,
    "ID of the application activity linked to this interview.",
  ),
  application_interview_plan_stage_id: field(
    Optional(Schema.String),
    "ID of the application stage record the interview belongs to.",
  ),
  created_by_hris_organization_user_id: field(
    Optional(Schema.String),
    "HRIS organization user who created the interview.",
  ),
};

export const AtsInterviewSchema = Schema.Struct({ ...AtsInterviewFields })
  .annotate({ description: "Interviews scheduled for applications." })
  .pipe(Iceberg.identifier("id"));

export const AtsFeedbackFields = {
  id: field(Schema.String, "ID."),
  status: field(Schema.String, "Submission status: `SUBMITTED`, `NOT_SUBMITTED`."),
  reviewer: field(
    Schema.Struct({
      reviewer_profile: field(
        Optional(
          Schema.Struct({
            type: field(
              Optional(Schema.String),
              "Participant type within the organization: `CLIENT`, `WORKER`.",
            ),
            country: field(Optional(Schema.String), "ISO 3166-1 alpha-2 country code."),
            pic_url: field(Optional(Schema.String), "Profile picture URL."),
            full_name: field(Optional(Schema.String), "Full name."),
            job_title: field(Optional(Schema.String), "Job title."),
            last_name: field(Optional(Schema.String), "Last name."),
            first_name: field(Optional(Schema.String), "First name."),
            work_email: field(Optional(Schema.String), "Work email."),
            hris_organization_user_id: field(Optional(Schema.String), "HRIS organization user ID."),
          }),
        ),
        "Reviewer profile.",
      ),
      participant_hris_organization_user_id: field(
        Schema.String,
        "HRIS organization user ID of the reviewer.",
      ),
    }),
    "Reviewer who owes or provided the feedback.",
  ),
  created_at: field(Timestamp, "When the feedback request was created."),
  updated_at: field(Timestamp, "When the feedback was last updated."),
  application: field(
    Schema.Struct({
      id: field(Schema.String, "Application identifier."),
      job: field(
        Schema.Struct({
          id: field(Schema.String, "Job identifier."),
          title: field(Schema.String, "Job title."),
        }),
        "Job of the application.",
      ),
      candidate: field(
        Schema.Struct({
          id: field(Schema.String, "Candidate identifier."),
          email: field(Schema.String, "Candidate email."),
          last_name: field(Schema.String, "Candidate last name."),
          first_name: field(Schema.String, "Candidate first name."),
        }),
        "Candidate on the application.",
      ),
      current_application_interview_plan_stage: field(
        Schema.NullOr(
          Schema.Struct({
            id: field(Schema.String, "Current application stage record."),
            interview_plan_stage: field(
              Schema.NullOr(
                Schema.Struct({
                  id: field(Schema.String, "Interview plan stage identifier."),
                  name: field(Schema.String, "Customer-defined stage name."),
                }),
              ),
              "Current interview plan stage.",
            ),
          }),
        ),
        "Where the candidate is now.",
      ),
    }),
    "Application the feedback is about.",
  ),
  submitted_at: field(
    Schema.NullOr(Timestamp),
    "When the feedback was submitted; null while still owed.",
  ),
  activity_type: field(Schema.NullOr(Schema.String), "Kind of activity the feedback belongs to."),
  feedback_form: field(
    Schema.Struct({
      id: field(Schema.String, "Feedback form identifier."),
      title: field(Schema.String, "Feedback form title."),
    }),
    "Scorecard template used.",
  ),
  form_responses: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          answer: field(
            Schema.optionalKey(Json),
            "Answer value; shape varies by question type (string, number, array, or object).",
          ),
          question_text: field(Schema.String, "Text of the scorecard question."),
          question_type: field(Schema.String, "Type of the question field."),
        }),
      ),
    ),
    "Submitted scorecard answers.",
  ),
  scheduled_interview: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Schema.String, "Scheduled interview identifier."),
        ends_at: field(Schema.NullOr(Timestamp), "Interview end."),
        starts_at: field(Schema.NullOr(Timestamp), "Interview start."),
        status_enum: field(Schema.String, "Interview status."),
        has_happened: field(
          Schema.Boolean,
          "True when the interview took place; combine with status NOT_SUBMITTED to find overdue scorecards.",
        ),
      }),
    ),
    "Interview the feedback was collected for; null for non-interview activities.",
  ),
  interview_plan_stage: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Schema.String, "Interview plan stage identifier."),
        name: field(Schema.String, "Customer-defined stage name."),
        category_type_slug: field(Schema.String, "Stage category: lead, active or completed."),
      }),
    ),
    "Interview plan stage the activity belongs to.",
  ),
  overall_recommendation: field(
    Schema.NullOr(
      Schema.Struct({
        scale_id: field(Schema.String, "Feedback scale identifier."),
        scale_title: field(Schema.NullOr(Schema.String), "Feedback scale title."),
        scale_item_id: field(Schema.String, "Selected scale item."),
        scale_item_label: field(Schema.String, "Label of the selected scale item."),
        scale_items_count: field(Schema.Int, "Number of items in the scale."),
        scale_item_position: field(
          Schema.Int,
          "Zero-based position of the selected item within its scale, lowest first — comparable across labels.",
        ),
      }),
    ),
    "Recommendation the reviewer selected; null while pending.",
  ),
  application_activity_id: field(Schema.String, "Activity the feedback belongs to."),
  application_interview_plan_stage_id: field(
    Schema.NullOr(Schema.String),
    "Application stage record the activity belongs to.",
  ),
};

export const AtsFeedbackSchema = Schema.Struct({ ...AtsFeedbackFields })
  .annotate({
    description: "Interview and evaluation feedback from reviewers, with their scorecard answers.",
  })
  .pipe(Iceberg.identifier("id"));

export const AtsOfferFields = {
  id: field(Schema.String, "Unique identifier."),
  email: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        body: field(Schema.String, "Email body."),
        subject: field(Schema.String, "Email subject."),
        sender_name: field(Schema.String, "Sender name."),
        recipient_cc: field(Optional(Schema.String), "Carbon-copy recipient email address."),
        recipient_to: field(Schema.String, "Primary recipient email address."),
        recipient_bcc: field(Optional(Schema.String), "Blind-carbon-copy recipient email address."),
      }),
    ),
    "Email details.",
  ),
  sent_at: field(
    Optional(Timestamp),
    "Time the offer reached the candidate, through Deel or another channel; null until it has been sent.",
  ),
  job_title: field(Optional(Schema.String), "Job title."),
  created_at: field(Optional(Timestamp), "Time the offer was created."),
  expires_at: field(
    Optional(Schema.String),
    "Date when the sent offer expires if the candidate has not responded.",
  ),
  replied_at: field(
    Optional(Timestamp),
    "Time the candidate replied (accepted or rejected) to the offer.",
  ),
  start_date: field(Optional(Timestamp), "Start date."),
  updated_at: field(Optional(Timestamp), "Time the offer was last updated."),
  application: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Application unique identifier."),
        job: field(
          Schema.Struct({
            id: field(Schema.String, "Job unique identifier."),
            title: field(Schema.String, "Job title."),
          }),
          "Job the application belongs to.",
        ),
        candidate: field(
          Schema.NullOr(
            Schema.Struct({
              id: field(Schema.String, "Candidate unique identifier."),
              last_name: field(Schema.String, "Candidate last name."),
              first_name: field(Schema.String, "Candidate first name."),
            }),
          ),
          "Candidate who received the offer.",
        ),
      }),
    ),
    "Application this offer was made on, so an offer identifies its own candidate and job without a second lookup.",
  ),
  worker_type: field(Optional(Schema.String), "Worker type."),
  country_code: field(Optional(Schema.String), "Country code."),
  offer_status: field(
    Optional(Schema.String),
    "Offer status: `CREATED`, `WAITING_FOR_APPROVAL`, `APPROVED`, `NOT_APPROVED`, `SENT`, `EXPIRED`, `ACCEPTED`, `REJECTED`.",
  ),
  attachment_id: field(Optional(Schema.String), "Attachment identifier."),
  custom_fields: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Schema.String, "ID."),
          name: field(Schema.String, "Custom field name."),
          type: field(
            Schema.String,
            "Type of custom field: `TEXT`, `PERCENTAGE`, `LIST`, `MULTISELECT`, `DATE`, `NUMBER`, `CURRENCY`, `HYPERLINK`.",
          ),
          required: field(Schema.Boolean, "Whether the custom field is required."),
          description: field(Optional(Schema.String), "Description of the custom field."),
        }),
      ),
    ),
    "Custom fields attached to the offer.",
  ),
  approval_rule_id: field(Optional(Schema.String), "Approval rule identifier."),
  additional_details: field(Optional(Schema.String), "Additional details about the offer."),
  approval_request_id: field(Optional(Schema.String), "Approval request identifier."),
  compensation_amount: field(Optional(Schema.Finite), "Compensation amount."),
  rejection_reason_id: field(Optional(Schema.String), "Rejection reason identifier."),
  compensation_currency: field(Optional(Schema.String), "Compensation currency."),
  compensation_period_slug: field(
    Optional(Schema.String),
    "Compensation period: `annually`, `monthly`, `semimonthly`, `biweekly`, `weekly`, `daily`, `hourly`.",
  ),
  offer_letter_template_id: field(Optional(Schema.String), "Offer letter template identifier."),
  application_interview_plan_stage_id: field(
    Optional(Schema.String),
    "Application interview plan stage identifier.",
  ),
};

export const AtsOfferSchema = Schema.Struct({ ...AtsOfferFields, readAt })
  .annotate({ description: "Job offers sent to candidates." })
  .pipe(Iceberg.identifier("id"));

export const AtsOpeningFields = {
  id: field(Schema.String, "ID."),
  team: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        name: field(Optional(Schema.String), "Name of the team."),
      }),
    ),
    "Team details.",
  ),
  title: field(Schema.String, "Title of the job opening."),
  status: field(Schema.String, "Current lifecycle status of the opening."),
  job_ids: field(Optional(Schema.Array(Schema.String)), "IDs of jobs linked to this opening."),
  team_id: field(Optional(Schema.String), "ID of the team this opening belongs to."),
  location: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        name: field(Optional(Schema.String), "Name of the location."),
        country: field(Optional(Schema.String), "ISO 3166-1 alpha-2 country code of the location."),
      }),
    ),
    "Location details.",
  ),
  filled_at: field(Optional(Timestamp), "When the opening was filled."),
  opened_at: field(Optional(Timestamp), "When the opening was last opened."),
  created_at: field(Timestamp, "ISO 8601 datetime when the opening was created."),
  updated_at: field(Timestamp, "ISO 8601 datetime when the opening was last updated."),
  location_id: field(Optional(Schema.String), "ID of the location associated with the opening."),
  opening_prefix: field(Schema.String, "Prefix of the opening identifier."),
  employment_type: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        name: field(Optional(Schema.String), "Name of the employment type."),
      }),
    ),
    "Employment type details.",
  ),
  filled_by_offer: field(
    Optional(
      Schema.Struct({
        start_date: field(Optional(Timestamp), "Start date from the accepted offer (ISO 8601)."),
        offer_status_enum: field(
          Optional(Schema.String),
          "Status of the filling offer: `ACCEPTED`.",
        ),
      }),
    ),
    "Accepted offer that filled this opening (latest ACCEPTED offer by update time).",
  ),
  is_confidential: field(Optional(Schema.Boolean), "Whether this opening is marked confidential."),
  target_hire_date: field(
    Optional(Timestamp),
    "Target date by which the opening should be filled (ISO 8601).",
  ),
  opening_type_slug: field(
    Schema.String,
    "Whether this opening is for a new hire or a backfill: `NEW_HIRE`, `BACKFILL`.",
  ),
  target_start_date: field(Optional(Timestamp), "Target start date for the new hire (ISO 8601)."),
  employment_type_id: field(
    Optional(Schema.String),
    "ID of the employment type associated with the opening.",
  ),
  opening_numeric_id: field(Schema.Int, "Numeric part of the opening identifier."),
  compensation_period: field(Optional(Schema.String), "Compensation period."),
  filled_by_application: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID of the application that filled this opening."),
        candidate: field(
          Optional(
            Schema.Struct({
              last_name: field(Optional(Schema.String), "Last name of the hired candidate."),
              first_name: field(Optional(Schema.String), "First name of the hired candidate."),
            }),
          ),
          "Minimal identity of the hired candidate.",
        ),
      }),
    ),
    "Application that filled this opening, including the hired candidate name.",
  ),
  max_compensation_amount: field(
    Optional(Schema.String),
    "Maximum compensation amount as a decimal string.",
  ),
  min_compensation_amount: field(
    Optional(Schema.String),
    "Minimum compensation amount as a decimal string.",
  ),
  filled_by_application_id: field(
    Optional(Schema.String),
    "ID of the application that filled this opening, if any.",
  ),
  compensation_currency_iso_code: field(
    Optional(Schema.String),
    "ISO 4217 currency code for compensation.",
  ),
  recruiter_hris_organization_user_id: field(
    Optional(Schema.String),
    "HRIS organization user ID of the recruiter responsible for the opening.",
  ),
  created_by_hris_organization_user_id: field(
    Optional(Schema.String),
    "HRIS organization user ID of the user who created this opening.",
  ),
  updated_by_hris_organization_user_id: field(
    Optional(Schema.String),
    "HRIS organization user ID of the user who last updated this opening.",
  ),
};

export const AtsOpeningSchema = Schema.Struct({ ...AtsOpeningFields, readAt })
  .annotate({ description: "Openings: the seats a job hires for." })
  .pipe(Iceberg.identifier("id"));

export const AtsHiringMemberFields = {
  id: field(Schema.String, "Unique identifier."),
  job_id: field(Optional(Schema.String), "Job this hiring team membership belongs to."),
  pic_url: field(Optional(Schema.String), "URL to the user's profile picture."),
  role_id: field(
    Optional(Schema.Int),
    "Identifier of the person's highest-precedence role on the job (any job-scoped role, built-in or custom), as defined in roles and permissions.",
  ),
  job_title: field(Optional(Schema.String), "User's job title."),
  last_name: field(Schema.String, "User's last name."),
  role_name: field(
    Optional(Schema.String),
    "Display name of the highest-precedence role on the job, including custom roles.",
  ),
  created_at: field(Timestamp, "Creation timestamp."),
  first_name: field(Schema.String, "User's first name."),
  updated_at: field(Optional(Timestamp), "Last update timestamp."),
  work_email: field(Schema.String, "User's work email address."),
  hris_organization_user_id: field(Schema.String, "ID of the HRIS organization user."),
};

export const AtsHiringMemberSchema = Schema.Struct({ ...AtsHiringMemberFields, readAt })
  .annotate({ description: "Members of each job's hiring team, with their role." })
  .pipe(Iceberg.identifier("id"));

export const AtsTagFields = {
  id: field(Schema.String, "ID."),
  label: field(Optional(Schema.String), "Display name of the tag."),
  created_at: field(Timestamp, "When the tag was created."),
  updated_at: field(Timestamp, "When the tag was last updated."),
  archived_at: field(
    Optional(Timestamp),
    "When the tag was archived; null while the tag is active and selectable.",
  ),
  tag_group_slug: field(Optional(Schema.String), "Tag group: `CANDIDATE`."),
  candidates_count: field(Optional(Schema.Int), "Number of candidates with this tag."),
  created_by_hris_organization_user_id: field(
    Optional(Schema.String),
    "ID of the user who created the tag, if any.",
  ),
  updated_by_hris_organization_user_id: field(
    Optional(Schema.String),
    "ID of the user who last updated the tag, if any.",
  ),
};

export const AtsTagSchema = Schema.Struct({ ...AtsTagFields, readAt })
  .annotate({ description: "Tags for candidates, archived ones included." })
  .pipe(Iceberg.identifier("id"));

export const AtsJobBoardFields = {
  id: field(Schema.String, "Job board unique identifier."),
  type_enum: field(
    Schema.String,
    "Type of the job board: `INTERNAL_CAREER_PAGE`, `EXTERNAL_CAREER_PAGE`, `LINKEDIN`.",
  ),
  created_at: field(Timestamp, "Time the job board was created."),
  updated_at: field(Timestamp, "Time the job board was last updated."),
  status_enum: field(
    Schema.String,
    "Current status of the job board: `ENABLED`, `DISABLED`, `ARCHIVED`.",
  ),
  settings_json: field(
    Schema.NullOr(
      Schema.Struct({
        company_id: field(
          Optional(Schema.String),
          "Company ID for external job boards (e.g., LinkedIn).",
        ),
      }),
    ),
    "Job board specific settings.",
  ),
  career_page_setting: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Career page setting unique identifier."),
        title: field(Schema.NullOr(Schema.String), "Title displayed on the career page."),
        url_slug: field(Schema.String, "URL slug for the career page."),
        is_primary: field(Schema.Boolean, "Whether this is the primary career page setting."),
        description: field(
          Schema.NullOr(Schema.String),
          "Description displayed on the career page.",
        ),
        organization_id: field(Schema.String, "Organization unique identifier."),
        banner_image_url: field(Schema.NullOr(Schema.String), "URL for the banner image."),
        should_show_logo: field(Schema.Boolean, "Whether to show the organization logo."),
        dark_mode_logo_url: field(Schema.NullOr(Schema.String), "URL for the logo in dark mode."),
        light_mode_logo_url: field(Schema.NullOr(Schema.String), "URL for the logo in light mode."),
        should_show_job_filters: field(Schema.Boolean, "Whether to show job filtering options."),
        preferred_organization_name: field(
          Schema.String,
          "Display name for the organization on the career page.",
        ),
        dark_mode_color_primary_hexcode: field(
          Schema.NullOr(Schema.String),
          "Primary color hex code for dark mode.",
        ),
        light_mode_color_primary_hexcode: field(
          Schema.NullOr(Schema.String),
          "Primary color hex code for light mode.",
        ),
        should_show_banner_on_job_details_page: field(
          Schema.Boolean,
          "Whether to show the banner on job details page.",
        ),
      }),
    ),
    "Career page settings associated with the job board.",
  ),
};

export const AtsJobBoardSchema = Schema.Struct({ ...AtsJobBoardFields, readAt })
  .annotate({ description: "Job boards that jobs are posted to." })
  .pipe(Iceberg.identifier("id"));

export const AtsReasonFields = {
  id: field(Schema.String, "ID."),
  label: field(Schema.String, "Label of the reason."),
  created_at: field(Timestamp, "Time the reason was created."),
  jobs_count: field(Optional(Schema.Finite), "Number of jobs associated with this reason."),
  updated_at: field(Optional(Timestamp), "Time the reason was last updated."),
  archived_at: field(
    Optional(Timestamp),
    "Time the reason was archived; null while the reason is active and selectable.",
  ),
  subgroup_slug: field(Optional(Schema.String), "Reason subgroup slug."),
  email_template: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "Email template ID."),
        title: field(Schema.String, "Email template title."),
      }),
    ),
    "Associated email template.",
  ),
  candidates_count: field(
    Optional(Schema.Finite),
    "Number of candidates associated with this reason.",
  ),
  reason_group_slug: field(
    Schema.String,
    "Reason group slug: `CANDIDATE_ARCHIVATION`, `OFFER_REJECTION`, `JOB_CLOSURE`, `INTERVIEW_CANCELLATION`.",
  ),
};

export const AtsReasonSchema = Schema.Struct({ ...AtsReasonFields, readAt })
  .annotate({
    description:
      "Reasons for archiving candidates, rejecting offers, closing jobs and cancelling interviews.",
  })
  .pipe(Iceberg.identifier("id"));

export const AtsDepartmentFields = {
  id: field(Schema.String, "ID."),
  name: field(Schema.String, "Name of the department."),
  created_at: field(Timestamp, "Time the department was created."),
  updated_at: field(Timestamp, "Time the department was last updated."),
  archived_at: field(
    Optional(Timestamp),
    "Time the department was archived; null while the department is active and selectable.",
  ),
};

export const AtsDepartmentSchema = Schema.Struct({ ...AtsDepartmentFields, readAt })
  .annotate({ description: "Departments used in hiring, archived ones included." })
  .pipe(Iceberg.identifier("id"));

export const AtsLocationFields = {
  id: field(Schema.String, "ID."),
  city: field(Optional(Schema.String), "City name."),
  name: field(Schema.String, "Name of the location/country."),
  created_at: field(Timestamp, "Time the location was created."),
  updated_at: field(Timestamp, "Time the location was last updated."),
  archived_at: field(
    Optional(Timestamp),
    "Time the location was archived; null while the location is active and selectable.",
  ),
  country_code: field(Optional(Schema.String), "ISO country code."),
  location_group: field(
    Optional(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        name: field(Schema.String, "Name of the location group."),
      }),
    ),
    "Location group information.",
  ),
  province_or_region_text: field(Optional(Schema.String), "Province or region text."),
};

export const AtsLocationSchema = Schema.Struct({ ...AtsLocationFields, readAt })
  .annotate({ description: "Locations used in hiring, archived ones included." })
  .pipe(Iceberg.identifier("id"));

export const AtsTeamFields = {
  id: field(Schema.String, "ID."),
  name: field(Schema.String, "Name of the team."),
  path: field(
    Schema.String,
    "Names of the team and every team above it, top-level first, joined by ' / '.",
  ),
  created_at: field(Timestamp, "Time the team was created."),
  updated_at: field(Timestamp, "Time the team was last updated."),
  archived_at: field(
    Optional(Timestamp),
    "Time the team was archived; null while the team is active and selectable.",
  ),
  parent_team_id: field(
    Schema.NullOr(Schema.String),
    "ID of the team directly above this one; null for a top-level team.",
  ),
  organization_id: field(Schema.String, "ID."),
  department_teams: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "ID of the department-team relationship."),
        department: field(
          Schema.Struct({
            id: field(Schema.String, "ID."),
            name: field(Schema.String, "Name of the department."),
          }),
          "Department.",
        ),
      }),
    ),
    "Array of department-team relationships.",
  ),
  richtext_description: field(Optional(Schema.String), "Rich text description of the team."),
};

export const AtsTeamSchema = Schema.Struct({ ...AtsTeamFields, readAt })
  .annotate({ description: "Teams used in hiring, sub-teams and archived ones included." })
  .pipe(Iceberg.identifier("id"));

export const AtsEmploymentTypeFields = {
  id: field(Schema.String, "ID."),
  name: field(Schema.String, "Name of the employment type."),
  created_at: field(Timestamp, "Time the employment type was created."),
  updated_at: field(Timestamp, "Time the employment type was last updated."),
};

export const AtsEmploymentTypeSchema = Schema.Struct({ ...AtsEmploymentTypeFields, readAt })
  .annotate({ description: "Employment types used in hiring." })
  .pipe(Iceberg.identifier("id"));

export const AtsApplicationSourceFields = {
  id: field(Schema.String, "Application source unique identifier."),
  name: field(
    Schema.NullOr(Schema.String),
    "Display name of the source in the organization, null when the organization has no record for a built-in source.",
  ),
  slug: field(Schema.String, "Application source slug."),
  created_at: field(Timestamp, "Timestamp of when the application source was created."),
  updated_at: field(Timestamp, "Timestamp of when the application source was last updated."),
};

export const AtsApplicationSourceSchema = Schema.Struct({ ...AtsApplicationSourceFields, readAt })
  .annotate({ description: "Where applications come from, such as a job board or a referral." })
  .pipe(Iceberg.identifier("id"));

export const AtsInterviewPlanStageFields = {
  key: field(Schema.String, "Job ID and stage ID, joined by `:`."),
  id: field(Schema.String, "Interview plan stage identifier."),
  name: field(Schema.String, "Customer-defined stage name."),
  job_id: field(Schema.String, "Job the interview plan is attached to."),
  position_number: field(
    Schema.Int,
    "Position of the stage in the interview plan; lower comes first.",
  ),
  default_type_slug: field(
    Schema.NullOr(Schema.String),
    "System stage type (new_lead, application_review, offer, hired, archived); null for custom stages.",
  ),
  interview_plan_id: field(Schema.String, "Interview plan the stage belongs to."),
  category_type_slug: field(Schema.String, "Stage category: `LEAD`, `ACTIVE`, `COMPLETED`."),
  current_applications_count: field(
    Schema.NullOr(Schema.Int),
    "Applications currently in this stage; null when the caller may not see the job's applications.",
  ),
  reached_applications_count: field(
    Schema.NullOr(Schema.Int),
    "Applications that have ever been in this stage, including ones since advanced, hired or archived; null when the caller may not see the job's applications.",
  ),
};

export const AtsInterviewPlanStageSchema = Schema.Struct({ ...AtsInterviewPlanStageFields, readAt })
  .annotate({
    description: "Interview plan stages of each job, in order, with application counts.",
  })
  .pipe(Iceberg.identifier("key"));

export const VmsRequisitionFields = {
  id: field(Schema.String, "ID."),
  title: field(Optional(Schema.String), "Job request title."),
  status: field(
    Optional(Schema.String),
    "Job request status: `ACTIVE`, `PAUSED`, `CLOSED`, `NOT_SHARED`.",
  ),
  vendors: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID."),
          name: field(Optional(Schema.String), "Name of the talent partner."),
          status: field(
            Optional(Schema.String),
            "Status of the talent partner on this job request: `APPROVED`, `REJECTED`, `PENDING_APPROVAL`, `HIDDEN_BY_HIRER`, `WITHDRAWN_BY_HIRER`, `WITHDRAWN_BY_VENDOR`.",
          ),
          fee_type: field(
            Optional(Schema.String),
            "Agreed fee type: `ONE_TIME_FIXED`, `ONE_TIME_PERCENTAGE`, `RECURRING_FIXED`, `RECURRING_PERCENTAGE`, `DEPRECATED`.",
          ),
          logo_url: field(Optional(Schema.String), "Talent partner logo URL."),
          fee_value: field(Optional(Schema.Finite), "Agreed fee value."),
          created_at: field(Optional(Timestamp), "When the talent partner was attached."),
          updated_at: field(Optional(Timestamp), "When the attachment was last updated."),
          rejected_reason: field(
            Optional(Schema.String),
            "Reason the talent partner rejected the job request.",
          ),
          status_updated_at: field(Optional(Timestamp), "When the status last changed."),
          work_order_status: field(
            Optional(Schema.String),
            "Status of the associated work order: `NOT_REQUIRED`, `AWAITING_CREATION`, `PENDING_VENDOR_SIGNATURE`, `REJECTED_BY_VENDOR`, `REJECTED_DUE_TO_INACTIVITY`, `REJECTED_BY_HIRER`, `SIGNED`.",
          ),
          hirer_withdrawn_reason: field(
            Optional(Schema.String),
            "Reason the client withdrew the talent partner.",
          ),
          vendor_withdrawn_reason: field(
            Optional(Schema.String),
            "Reason the talent partner withdrew.",
          ),
          work_order_status_updated_at: field(
            Optional(Timestamp),
            "When the work order status last changed.",
          ),
        }),
      ),
    ),
    "Talent partners attached to the job request.",
  ),
  yoe_min: field(Optional(Schema.Int), "Minimum years of experience required."),
  currency: field(Optional(Schema.String), "ISO 4217 currency code of the rate."),
  end_date: field(Optional(Timestamp), "Requested end date."),
  quantity: field(Optional(Schema.Int), "Number of open positions."),
  rate_max: field(Optional(Schema.Finite), "Upper bound of the rate range."),
  rate_min: field(Optional(Schema.Finite), "Lower bound of the rate range."),
  locations: field(
    Optional(Schema.Array(Schema.String)),
    "ISO 3166-1 alpha-2 country codes the job request targets.",
  ),
  work_mode: field(Optional(Schema.String), "Work mode."),
  close_note: field(
    Optional(Schema.String),
    "Free-text note recorded when closing the job request.",
  ),
  created_at: field(Optional(Timestamp), "When the job request was created."),
  job_family: field(Optional(Schema.String), "Job family."),
  rate_scale: field(Optional(Schema.String), "Scale the rate range is expressed in."),
  start_date: field(Optional(Timestamp), "Requested start date."),
  updated_at: field(Optional(Timestamp), "When the job request was last updated."),
  description: field(Optional(Schema.String), "Job request description."),
  close_reason: field(Optional(Schema.String), "Reason the job request was closed."),
  organization: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        name: field(Optional(Schema.String), "Organization name."),
      }),
    ),
    "Organization the job request belongs to.",
  ),
  contract_type: field(Optional(Schema.String), "Contract type of the job request."),
  total_vendors: field(
    Optional(Schema.Int),
    "Number of talent partners attached to the job request.",
  ),
  service_status: field(Optional(Schema.String), "Whether Deel can service the job request."),
  approval_status: field(
    Optional(Schema.String),
    "Approval status of the job request: `NOT_REQUESTED`, `REQUESTED`, `APPROVED`, `REJECTED`, `CANCELLED`.",
  ),
  candidate_count: field(Optional(Schema.Int), "Total number of candidates on the job request."),
  candidate_limit: field(
    Optional(Schema.Int),
    "Maximum number of candidates each talent partner may submit.",
  ),
  employment_type: field(Optional(Schema.String), "Employment type."),
  hours_per_month: field(Optional(Schema.Int), "Expected hours per month."),
  approval_policy_id: field(
    Optional(Schema.String),
    "Identifier of the approval policy applied to the job request.",
  ),
  contract_length_type: field(
    Optional(Schema.String),
    "Whether the engagement is fixed-term or indefinite.",
  ),
  marked_as_inactive_at: field(
    Optional(Timestamp),
    "When the job request was flagged as inactive, if it was.",
  ),
  total_hired_candidates: field(
    Optional(Schema.Int),
    "Number of candidates hired on this job request.",
  ),
  total_vendors_per_status: field(
    Schema.optionalKey(Json),
    "Count of attached talent partners per status.",
  ),
  has_non_vendor_candidates: field(
    Optional(Schema.Boolean),
    "Whether the job request has candidates not sourced through a talent partner.",
  ),
  ready_to_hire_candidates_count: field(
    Optional(Schema.Int),
    "Candidates who accepted an offer and are ready to be hired.",
  ),
  ready_for_offer_candidates_count: field(
    Optional(Schema.Int),
    "Candidates ready to receive an offer.",
  ),
  pending_interview_candidates_count: field(
    Optional(Schema.Int),
    "Candidates awaiting an interview.",
  ),
  pending_initial_screening_candidates_count: field(
    Optional(Schema.Int),
    "Candidates awaiting initial screening.",
  ),
};

export const VmsRequisitionSchema = Schema.Struct({ ...VmsRequisitionFields, readAt })
  .annotate({ description: "Deel Talent job requests sent to vendors." })
  .pipe(Iceberg.identifier("id"));
