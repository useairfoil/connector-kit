import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  CandidateApplicationSchema,
  CandidateSchema,
  HeadcountPositionFields,
  HeadcountPositionSchema,
  HeadcountPriorityFields,
  HeadcountPrioritySchema,
  JobRequisitionSchema,
} from "../schemas/recruiting";
import { type ResourceContext, snapshot, sorted } from "./shared";

export const makeHeadcountPositions = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "headcount_positions",
    rowSchema: HeadcountPositionSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(HeadcountPositionFields), "/headcount-positions/"),
    )),
  });
});

export const makeHeadcountPriorities = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "headcount_priorities",
    rowSchema: HeadcountPrioritySchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(HeadcountPriorityFields), "/headcount-priorities/"),
    )),
  });
});

export const makeJobRequisitions = (context: ResourceContext) =>
  Resource.entity({
    name: "job_requisitions",
    rowSchema: JobRequisitionSchema,
    version: "updated_at",
    ...sorted(context, JobRequisitionSchema, "/job-requisitions/"),
  });

export const makeCandidates = (context: ResourceContext) =>
  Resource.entity({
    name: "candidates",
    rowSchema: CandidateSchema,
    version: "updated_at",
    ...sorted(context, CandidateSchema, "/candidates/"),
  });

export const makeCandidateApplications = (context: ResourceContext) =>
  Resource.entity({
    name: "candidate_applications",
    rowSchema: CandidateApplicationSchema,
    version: "updated_at",
    ...sorted(context, CandidateApplicationSchema, "/candidate-applications/"),
  });
