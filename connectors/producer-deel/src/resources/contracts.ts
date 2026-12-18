import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema, Struct } from "effect";

import type { ListRequest } from "../client/client";

import {
  EorContractDetailsFields,
  EorContractDetailsSchema,
  EorContractOffboardingFields,
  EorContractOffboardingSchema,
  ContractAdjustmentFields,
  ContractAdjustmentSchema,
  ContractAmendmentFields,
  ContractAmendmentSchema,
  ContractCustomFieldValueFields,
  ContractCustomFieldValueSchema,
  ContractDetailsFields,
  ContractDetailsSchema,
  ContractMilestoneFields,
  ContractMilestoneSchema,
  ContractTaskFields,
  ContractTaskSchema,
  EorContractAmendmentFields,
  EorContractAmendmentSchema,
  OffCyclePaymentFields,
  OffCyclePaymentSchema,
  PaymentCycleFields,
  PaymentCycleSchema,
} from "../schemas/contracts";
import { daily, perParentRows, perParentSnapshot, type ResourceContext, snapshot } from "./shared";
import { contracts } from "./workforce";

const withoutParent = <F extends Schema.Struct.Fields>(fields: F) =>
  Schema.Struct(fields).mapFields(Struct.omit(["contract_id", "key"]));

/** Joins the contract ID with the row ID, which may repeat across contracts. */
const withKey = <R extends { readonly contract_id: string; readonly id: string }>(
  rows: ReadonlyArray<R>,
) => rows.map((row) => ({ ...row, key: `${row.contract_id}:${row.id}` }));

const contractorTypes = new Set([
  "ongoing_time_based",
  "time_based",
  "pay_as_you_go_time_based",
  "milestones",
  "payg_milestones",
  "payg_tasks",
  "commission",
]);

/**
 * Reads a list under each contract of the given types, or every contract.
 * Rows get the contract ID. A contract removed since the list gives no rows.
 */
const perContract = <A extends object>(
  context: ResourceContext,
  item: Schema.Decoder<A>,
  path: (id: string) => string,
  options: { readonly types?: (type: string) => boolean; readonly request?: ListRequest } = {},
) =>
  perParentRows(
    contracts(context).pipe(
      Effect.map((all) => all.filter((contract) => options.types?.(contract.type) ?? true)),
    ),
    (contract) =>
      context.client
        .listIfFound(item, path(contract.id), options.request)
        .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, contract_id: contract.id })))),
  );

export const makeContractDetails = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(contracts(context), (contract) =>
    context.client
      .oneIfFound(Schema.Struct(ContractDetailsFields), `/contracts/${contract.id}`)
      .pipe(Effect.map(Option.toArray)),
  );
  return Resource.entity({
    name: "contract_details",
    rowSchema: ContractDetailsSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeContractAmendments = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "contract_amendments",
    rowSchema: ContractAmendmentSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      perContract(
        context,
        withoutParent(ContractAmendmentFields),
        (id) => `/contracts/${id}/amendments`,
        {
          // EOR contracts have their own, in `eor_contract_amendments`.
          types: (type) => type !== "eor",
          request: { paging: { kind: "cursor", size: 100 } },
        },
      ),
    )),
  });
});

export const makeEorContractAmendments = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "eor_contract_amendments",
    rowSchema: EorContractAmendmentSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      perContract(
        context,
        withoutParent(EorContractAmendmentFields),
        (id) => `/eor/contracts/${id}/amendments`,
        { types: (type) => type === "eor" },
      ),
    )),
  });
});

export const makeContractAdjustments = Effect.fnUntraced(function* (context: ResourceContext) {
  // Rows carry their own `contract_id`.
  const read = perParentRows(contracts(context), (contract) =>
    context.client.listIfFound(
      Schema.Struct(ContractAdjustmentFields),
      `/contracts/${contract.id}/adjustments`,
    ),
  );
  return Resource.entity({
    name: "contract_adjustments",
    rowSchema: ContractAdjustmentSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeContractMilestones = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "contract_milestones",
    rowSchema: ContractMilestoneSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      perContract(
        context,
        withoutParent(ContractMilestoneFields),
        (id) => `/contracts/${id}/milestones`,
        { types: (type) => type === "milestones" || type === "payg_milestones" },
      ),
    )),
  });
});

export const makeOffCyclePayments = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "contract_off_cycle_payments",
    rowSchema: OffCyclePaymentSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      perContract(
        context,
        withoutParent(OffCyclePaymentFields),
        (id) => `/contracts/${id}/off-cycle-payments`,
      ),
    )),
  });
});

export const makePaymentCycles = Effect.fnUntraced(function* (context: ResourceContext) {
  const { rows, check } = perContract(
    context,
    withoutParent(PaymentCycleFields),
    (id) => `/contracts/${id}/payment_cycles`,
    { types: (type) => contractorTypes.has(type) },
  );
  return Resource.entity({
    name: "contract_payment_cycles",
    rowSchema: PaymentCycleSchema,
    version: "readAt",
    ...(yield* snapshot(rows.pipe(Effect.map(withKey)), daily, check)),
  });
});

export const makeContractTasks = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "contract_tasks",
    rowSchema: ContractTaskSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(
      perContract(context, withoutParent(ContractTaskFields), (id) => `/contracts/${id}/tasks`, {
        types: (type) => type === "payg_tasks",
      }),
    )),
  });
});

export const makeContractCustomFieldValues = Effect.fnUntraced(function* (
  context: ResourceContext,
) {
  const { rows, check } = perContract(
    context,
    withoutParent(ContractCustomFieldValueFields),
    (id) => `/contracts/${id}/custom_fields`,
  );
  return Resource.entity({
    name: "contract_custom_field_values",
    rowSchema: ContractCustomFieldValueSchema,
    version: "readAt",
    ...(yield* snapshot(rows.pipe(Effect.map(withKey)), daily, check)),
  });
});

const eorContracts = (context: ResourceContext) =>
  contracts(context).pipe(Effect.map((all) => all.filter((contract) => contract.type === "eor")));

export const makeEorContractDetails = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(eorContracts(context), (contract) =>
    context.client
      // Not in `data`. Needs permission to see pay.
      .oneIfFound(
        Schema.Struct(EorContractDetailsFields),
        `/eor/contracts/${contract.id}/details`,
        {
          bare: true,
        },
      )
      .pipe(Effect.map(Option.toArray)),
  );
  return Resource.entity({
    name: "eor_contract_details",
    rowSchema: EorContractDetailsSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeEorContractOffboarding = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(eorContracts(context), (contract) =>
    context.client
      // A 404 means no offboarding request.
      .oneIfFound(
        withoutParent(EorContractOffboardingFields),
        `/eor/contracts/${contract.id}/offboarding`,
      )
      .pipe(
        Effect.map((found) =>
          Option.toArray(found).map((row) => ({ ...row, contract_id: contract.id })),
        ),
      ),
  );
  return Resource.entity({
    name: "eor_contract_offboarding",
    rowSchema: EorContractOffboardingSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});
