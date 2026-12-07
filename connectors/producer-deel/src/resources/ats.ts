import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema, Struct } from "effect";

import type { Params } from "../client/client";

import {
  AtsApplicationFields,
  AtsApplicationSchema,
  AtsApplicationSourceFields,
  AtsApplicationSourceSchema,
  AtsCandidateFields,
  AtsCandidateSchema,
  AtsDepartmentFields,
  AtsDepartmentSchema,
  AtsEmploymentTypeFields,
  AtsEmploymentTypeSchema,
  AtsFeedbackFields,
  AtsFeedbackSchema,
  AtsHiringMemberFields,
  AtsHiringMemberSchema,
  AtsInterviewFields,
  AtsInterviewPlanStageFields,
  AtsInterviewPlanStageSchema,
  AtsInterviewSchema,
  AtsJobBoardFields,
  AtsJobBoardSchema,
  AtsJobFields,
  AtsJobPostingFields,
  AtsJobPostingSchema,
  AtsJobSchema,
  AtsLocationFields,
  AtsLocationSchema,
  AtsOfferFields,
  AtsOfferSchema,
  AtsOpeningFields,
  AtsOpeningSchema,
  AtsReasonFields,
  AtsReasonSchema,
  AtsTagFields,
  AtsTagSchema,
  AtsTeamFields,
  AtsTeamSchema,
  VmsRequisitionFields,
  VmsRequisitionSchema,
} from "../schemas/ats";
import {
  incremental,
  perParentRows,
  perParentSnapshot,
  type ResourceContext,
  snapshot,
} from "./shared";

const cursor = { kind: "cursor", size: 100 } as const;

// These lists only filter by `updated_after`, so a backfill reads up to now.
const updatedAfter = (from: Option.Option<string>): Params =>
  Option.match(from, { onNone: () => ({}), onSome: (at) => ({ updated_after: at }) });

export const makeAtsJobs = ({ client }: ResourceContext) =>
  Resource.entity({
    name: "ats_jobs",
    rowSchema: AtsJobSchema,
    version: "updated_at",
    ...incremental(
      {
        client,
        item: Schema.Struct(AtsJobFields),
        path: "/ats/jobs",
        request: { paging: cursor },
      },
      updatedAfter,
    ),
  });

export const makeAtsApplications = ({ client }: ResourceContext) =>
  Resource.entity({
    name: "ats_applications",
    rowSchema: AtsApplicationSchema,
    version: "updated_at",
    ...incremental(
      {
        client,
        item: Schema.Struct(AtsApplicationFields),
        path: "/ats/applications",
        request: { paging: { kind: "cursor", size: 500 } },
      },
      updatedAfter,
    ),
  });

export const makeAtsCandidates = ({ client }: ResourceContext) =>
  Resource.entity({
    name: "ats_candidates",
    rowSchema: AtsCandidateSchema,
    version: "updated_at",
    ...incremental(
      {
        client,
        item: Schema.Struct(AtsCandidateFields),
        path: "/ats/candidates",
        request: { paging: cursor },
      },
      updatedAfter,
    ),
  });

export const makeAtsJobPostings = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_job_postings",
    rowSchema: AtsJobPostingSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsJobPostingFields), "/ats/job-postings", {
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsInterviews = ({ client }: ResourceContext) =>
  Resource.entity({
    name: "ats_interviews",
    rowSchema: AtsInterviewSchema,
    version: "updated_at",
    ...incremental(
      {
        client,
        item: Schema.Struct(AtsInterviewFields),
        path: "/ats/interviews",
        request: { paging: cursor },
      },
      updatedAfter,
    ),
  });

export const makeAtsFeedback = ({ client }: ResourceContext) =>
  Resource.entity({
    name: "ats_feedback",
    rowSchema: AtsFeedbackSchema,
    version: "updated_at",
    ...incremental(
      {
        client,
        item: Schema.Struct(AtsFeedbackFields),
        path: "/ats/feedbacks",
        // The scorecard answers, with those marked sensitive. Pages hold at most 50 with them.
        request: {
          params: { include: "FORM_RESPONSES", should_hide_sensitive_fields: false },
          paging: { kind: "cursor", size: 50 },
        },
      },
      updatedAfter,
    ),
  });

export const makeAtsOffers = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_offers",
    rowSchema: AtsOfferSchema,
    version: "readAt",
    // The list has no page params.
    ...(yield* snapshot(client.list(Schema.Struct(AtsOfferFields), "/ats/offers"))),
  });
});

export const makeAtsOpenings = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_openings",
    rowSchema: AtsOpeningSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsOpeningFields), "/ats/openings", { paging: cursor }),
    )),
  });
});

export const makeAtsHiringMembers = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_hiring_members",
    rowSchema: AtsHiringMemberSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsHiringMemberFields), "/ats/hiring-members", {
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsTags = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_tags",
    rowSchema: AtsTagSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsTagFields), "/ats/tags", {
        params: { include_archived: true },
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsJobBoards = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_job_boards",
    rowSchema: AtsJobBoardSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsJobBoardFields), "/ats/job-boards", { paging: cursor }),
    )),
  });
});

// The list needs a group.
const reasonGroups = [
  "CANDIDATE_ARCHIVATION",
  "OFFER_REJECTION",
  "JOB_CLOSURE",
  "INTERVIEW_CANCELLATION",
];

export const makeAtsReasons = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_reasons",
    rowSchema: AtsReasonSchema,
    version: "readAt",
    ...(yield* snapshot(
      Effect.forEach(reasonGroups, (group) =>
        client.list(Schema.Struct(AtsReasonFields), "/ats/reasons", {
          params: { reason_group_slug: group, include_archived: true },
          paging: cursor,
        }),
      ).pipe(Effect.map((groups) => groups.flat())),
    )),
  });
});

export const makeAtsDepartments = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_departments",
    rowSchema: AtsDepartmentSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsDepartmentFields), "/ats/departments", {
        params: { include_archived: true },
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsLocations = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_locations",
    rowSchema: AtsLocationSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsLocationFields), "/ats/locations", {
        version: "2026-09-01",
        params: { include_archived: true },
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsTeams = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_teams",
    rowSchema: AtsTeamSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsTeamFields), "/ats/teams", {
        // Without `include_sub_teams`, the list has only top-level teams and no pages.
        params: { include_sub_teams: true, include_archived: true },
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsEmploymentTypes = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_employment_types",
    rowSchema: AtsEmploymentTypeSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsEmploymentTypeFields), "/ats/employment-types", {
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsApplicationSources = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "ats_application_sources",
    rowSchema: AtsApplicationSourceSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AtsApplicationSourceFields), "/ats/application-sources", {
        paging: cursor,
      }),
    )),
  });
});

export const makeAtsInterviewPlanStages = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(
    context.client.list(Schema.Struct(AtsJobFields), "/ats/jobs", { paging: cursor }),
    (job) =>
      context.client
        .listIfFound(
          Schema.Struct(AtsInterviewPlanStageFields).mapFields(Struct.omit(["key"])),
          `/ats/jobs/${job.id}/interview-plan-stages`,
        )
        // Jobs can share an interview plan, and so its stages.
        .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, key: `${job.id}:${row.id}` })))),
  );
  return Resource.entity({
    name: "ats_interview_plan_stages",
    rowSchema: AtsInterviewPlanStageSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeVmsRequisitions = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "vms_requisitions",
    rowSchema: VmsRequisitionSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(VmsRequisitionFields), "/vms/requisitions", { paging: cursor }),
    )),
  });
});
