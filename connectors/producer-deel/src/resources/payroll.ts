import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema, Struct } from "effect";

import {
  CostCenterFields,
  CostCenterSchema,
  GpPayslipFields,
  GpPayslipSchema,
  GrossToNetFields,
  GrossToNetSchema,
  PayrollCycleFields,
  PayrollCycleSchema,
  PayrollGroupFields,
  PayrollGroupSchema,
  PayrollReportFields,
  PayrollReportSchema,
} from "../schemas/payroll";
import { legalEntities } from "./organization";
import { perParentRows, perParentSnapshot, type ResourceContext } from "./shared";
import { contracts } from "./workforce";

const PayrollCycleApiSchema = Schema.Struct(PayrollCycleFields);
const cursor = { kind: "cursor", size: 100 } as const;

/** Payroll cycles of every legal entity, for this table and gross-to-net. */
const payrollCycles = (context: ResourceContext) =>
  perParentRows(legalEntities(context), (entity) =>
    context.client.listIfFound(
      PayrollCycleApiSchema,
      `/legal-entities/${entity.id}/payroll-events`,
      { paging: cursor },
    ),
  );

export const makeGpPayslips = Effect.fnUntraced(function* (context: ResourceContext) {
  // Only Global Payroll contracts have these. The path takes the worker ID.
  const read = perParentRows(
    contracts(context).pipe(
      Effect.map((all) =>
        all.flatMap((contract) =>
          contract.type === "global_payroll" && contract.worker ? [contract.worker.id] : [],
        ),
      ),
      Effect.map((ids) => [...new Set(ids)]),
    ),
    (workerId) =>
      context.client
        .listIfFound(
          Schema.Struct(GpPayslipFields).mapFields(Struct.omit(["worker_id"])),
          `/gp/workers/${workerId}/payslips`,
        )
        .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, worker_id: workerId })))),
  );
  return Resource.entity({
    name: "gp_payslips",
    rowSchema: GpPayslipSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeCostCenters = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(legalEntities(context), (entity) =>
    context.client
      .listIfFound(
        Schema.Struct(CostCenterFields).mapFields(Struct.omit(["legal_entity_id"])),
        `/legal-entities/${entity.id}/cost-centers`,
      )
      .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, legal_entity_id: entity.id })))),
  );
  return Resource.entity({
    name: "legal_entity_cost_centers",
    rowSchema: CostCenterSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makePayrollCycles = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "payroll_cycles",
    rowSchema: PayrollCycleSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(payrollCycles(context))),
  });
});

export const makePayrollReports = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(legalEntities(context), (entity) =>
    context.client
      .listIfFound(
        Schema.Struct(PayrollReportFields).mapFields(Struct.omit(["legal_entity_id"])),
        `/gp/legal-entities/${entity.id}/reports`,
      )
      .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, legal_entity_id: entity.id })))),
  );
  return Resource.entity({
    name: "payroll_reports",
    rowSchema: PayrollReportSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeGrossToNet = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(
    payrollCycles(context).rows.pipe(
      Effect.map((cycles) => cycles.filter((cycle) => cycle.has_g2n_report)),
    ),
    (cycle) =>
      context.client
        .listIfFound(
          Schema.Struct(GrossToNetFields).mapFields(Struct.omit(["key", "cycle_id"])),
          `/reports/payroll/cycles/${cycle.id}/gross-to-net`,
          { paging: cursor },
        )
        .pipe(
          Effect.map((rows) =>
            rows.map((row) => ({
              ...row,
              key: `${cycle.id}:${row.contract_oid ?? ""}`,
              cycle_id: cycle.id,
            })),
          ),
        ),
  );
  return Resource.entity({
    name: "payroll_gross_to_net",
    rowSchema: GrossToNetSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makePayrollGroups = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(legalEntities(context), (entity) =>
    context.client
      .listIfFound(
        Schema.Struct(PayrollGroupFields).mapFields(Struct.omit(["legal_entity_id"])),
        "/payroll-groups",
        // Calendars are of the current year.
        { params: { legalEntityId: entity.id }, paging: { kind: "cursor", size: 15 } },
      )
      .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, legal_entity_id: entity.id })))),
  );
  return Resource.entity({
    name: "payroll_groups",
    rowSchema: PayrollGroupSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});
