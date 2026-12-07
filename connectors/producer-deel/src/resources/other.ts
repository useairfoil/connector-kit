import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  ContractTemplateFields,
  ContractTemplateSchema,
  ContractTerminationReasonFields,
  ContractTerminationReasonSchema,
  CountryFields,
  CountrySchema,
  CurrencyFields,
  CurrencySchema,
  ItAssetFields,
  ItAssetSchema,
  ItOrderFields,
  ItOrderSchema,
  ItPolicyFields,
  ItPolicySchema,
  JobTitleFields,
  JobTitleSchema,
  PaymentPolicyFields,
  PaymentPolicySchema,
  SeniorityFields,
  SenioritySchema,
} from "../schemas/other";
import { daily, type ResourceContext, snapshot } from "./shared";

export const makeItAssets = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "it_assets",
    rowSchema: ItAssetSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(ItAssetFields), "/it/assets", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeItOrders = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "it_orders",
    rowSchema: ItOrderSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(ItOrderFields), "/it/orders", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeCountries = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "countries",
    rowSchema: CountrySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(CountryFields), "/lookups/countries"), daily)),
  });
});

export const makeCurrencies = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "currencies",
    rowSchema: CurrencySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(CurrencyFields), "/lookups/currencies"), daily)),
  });
});

export const makeJobTitles = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "job_titles",
    rowSchema: JobTitleSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(JobTitleFields), "/lookups/job-titles", {
        paging: { kind: "cursor", param: "after_cursor" },
      }),
      daily,
    )),
  });
});

export const makeSeniorities = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "seniorities",
    rowSchema: SenioritySchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(SeniorityFields), "/lookups/seniorities"),
      daily,
    )),
  });
});

export const makeItPolicies = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "it_policies",
    rowSchema: ItPolicySchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(ItPolicyFields), "/it/policies"))),
  });
});

export const makeContractTemplates = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "contract_templates",
    rowSchema: ContractTemplateSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(Schema.Struct(ContractTemplateFields), "/contract-templates"))),
  });
});

export const makePaymentPolicies = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "payment_policies",
    rowSchema: PaymentPolicySchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(PaymentPolicyFields), "/work-statement-payment-policies"),
    )),
  });
});

export const makeContractTerminationReasons = Effect.fnUntraced(function* ({
  client,
}: ResourceContext) {
  return Resource.entity({
    name: "contract_termination_reasons",
    rowSchema: ContractTerminationReasonSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(
        Schema.Struct(ContractTerminationReasonFields),
        "/contracts/termination-reasons",
        {
          paging: { kind: "cursor", size: 100 },
        },
      ),
      daily,
    )),
  });
});
