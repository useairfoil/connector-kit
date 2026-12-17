import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  ChangeLogApiSchema,
  CompensationBandsDetailSchema,
  CompensationSchema,
  JobAssignmentChangeLogSchema,
  JobAssignmentFields,
  JobAssignmentSchema,
  JobCodeChangeLogSchema,
  JobPayRateExceptionChangeLogSchema,
  ScheduledJobAssignmentFields,
  ScheduledJobAssignmentSchema,
  UserSchema,
  WorkerSchema,
  WorkerTimeSplitFields,
  WorkerTimeSplitSchema,
} from "../schemas/workforce";
import { IdOnly, perParentRows, daily, type ResourceContext, snapshot, sorted } from "./shared";

export const makeWorkers = (context: ResourceContext) =>
  Resource.entity({
    name: "workers",
    rowSchema: WorkerSchema,
    version: "updated_at",
    ...sorted(context, WorkerSchema, "/workers/", { expand: "custom_fields" }),
  });

export const makeUsers = (context: ResourceContext) =>
  Resource.entity({
    name: "users",
    rowSchema: UserSchema,
    version: "updated_at",
    ...sorted(context, UserSchema, "/users/"),
  });

export const makeCompensations = (context: ResourceContext) =>
  Resource.entity({
    name: "compensations",
    rowSchema: CompensationSchema,
    version: "updated_at",
    ...sorted(context, CompensationSchema, "/compensations/"),
  });

export const makeCompensationBandsDetails = (context: ResourceContext) =>
  Resource.entity({
    name: "compensation_bands_details",
    rowSchema: CompensationBandsDetailSchema,
    version: "updated_at",
    ...sorted(context, CompensationBandsDetailSchema, "/compensation-bands-details/"),
  });

export const makeJobAssignments = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "job_assignments",
    rowSchema: JobAssignmentSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(JobAssignmentFields), "/job-assignments/"))),
  });
});

export const makeScheduledJobAssignments = Effect.fnUntraced(function* ({
  client,
}: ResourceContext) {
  return Resource.entity({
    name: "scheduled_job_assignments",
    rowSchema: ScheduledJobAssignmentSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(ScheduledJobAssignmentFields), "/scheduled-job-assignments/"),
    )),
  });
});

export const makeWorkerTimeSplits = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "worker_time_splits",
    rowSchema: WorkerTimeSplitSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(WorkerTimeSplitFields), "/worker-time-splits/"))),
  });
});

export const makeJobAssignmentChangeLogs = Effect.fnUntraced(function* ({
  client,
}: ResourceContext) {
  const read = perParentRows(client.list(IdOnly, "/job-assignments/"), (parent) =>
    client.list(ChangeLogApiSchema, `/job-assignments/${parent.id}/change-log/`).pipe(
      Effect.map((rows) =>
        rows.map((row) => ({
          ...row,
          job_assignment_id: parent.id,
          key: `${parent.id}:${row.id}`,
        })),
      ),
    ),
  );
  return Resource.entity({
    name: "job_assignment_change_logs",
    rowSchema: JobAssignmentChangeLogSchema,
    version: "readAt",
    ...(yield* snapshot(read.rows, daily, read.check)),
  });
});

export const makeJobCodeChangeLogs = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  const read = perParentRows(client.list(IdOnly, "/job-codes/"), (parent) =>
    client
      .list(ChangeLogApiSchema, `/job-codes/${parent.id}/change-log/`)
      .pipe(
        Effect.map((rows) =>
          rows.map((row) => ({ ...row, job_code_id: parent.id, key: `${parent.id}:${row.id}` })),
        ),
      ),
  );
  return Resource.entity({
    name: "job_code_change_logs",
    rowSchema: JobCodeChangeLogSchema,
    version: "readAt",
    ...(yield* snapshot(read.rows, daily, read.check)),
  });
});

export const makeJobPayRateExceptionChangeLogs = Effect.fnUntraced(function* ({
  client,
}: ResourceContext) {
  const read = perParentRows(client.list(IdOnly, "/job-pay-rate-exceptions/"), (parent) =>
    client.list(ChangeLogApiSchema, `/job-pay-rate-exceptions/${parent.id}/change-log/`).pipe(
      Effect.map((rows) =>
        rows.map((row) => ({
          ...row,
          job_pay_rate_exception_id: parent.id,
          key: `${parent.id}:${row.id}`,
        })),
      ),
    ),
  );
  return Resource.entity({
    name: "job_pay_rate_exception_change_logs",
    rowSchema: JobPayRateExceptionChangeLogSchema,
    version: "readAt",
    ...(yield* snapshot(read.rows, daily, read.check)),
  });
});
