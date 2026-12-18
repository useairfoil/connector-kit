import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema, Struct } from "effect";

import { PeopleCustomFieldValueFields, PeopleCustomFieldValueSchema } from "../schemas/contracts";
import {
  ContractFields,
  ContractSchema,
  OffboardingFields,
  OffboardingSchema,
  OnboardingFields,
  OnboardingSchema,
  PersonFields,
  PersonSchema,
} from "../schemas/workforce";
import { perParentRows, perParentSnapshot, type ResourceContext, snapshot } from "./shared";

const ContractApiSchema = Schema.Struct(ContractFields);
const PersonApiSchema = Schema.Struct(PersonFields);

/** Contracts, for this table and the tables read per contract. */
export const contracts = ({ client }: ResourceContext) =>
  client.list(ContractApiSchema, "/contracts", {
    params: { expand: "cost_centers,custom_fields" },
    paging: { kind: "cursor", param: "after_cursor", size: 50 },
  });

/** People, for this table and the tables read per person. */
export const people = ({ client }: ResourceContext) =>
  client.list(PersonApiSchema, "/people", { paging: { kind: "offset", size: 200 } });

export const makeContracts = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "contracts",
    rowSchema: ContractSchema,
    version: "readAt",
    ...(yield* snapshot(contracts(context))),
  });
});

export const makePeople = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "people",
    rowSchema: PersonSchema,
    version: "readAt",
    ...(yield* snapshot(people(context))),
  });
});

export const makeOnboarding = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "onboarding_tracker",
    rowSchema: OnboardingSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(OnboardingFields), "/onboarding/tracker", {
        paging: { kind: "cursor", size: 200 },
      }),
    )),
  });
});

export const makeOffboarding = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "offboarding_tracker",
    rowSchema: OffboardingSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(OffboardingFields), "/offboarding/tracker", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makePeopleCustomFieldValues = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(
    people(context).pipe(
      Effect.map((all) => all.flatMap((person) => (person.worker_id ? [person.worker_id] : []))),
    ),
    (workerId) =>
      context.client
        .listIfFound(
          Schema.Struct(PeopleCustomFieldValueFields).mapFields(Struct.omit(["key", "worker_id"])),
          `/people/${workerId}/custom_fields`,
        )
        .pipe(
          Effect.map((rows) =>
            rows.map((row) => ({ ...row, key: `${workerId}:${row.id}`, worker_id: workerId })),
          ),
        ),
  );
  return Resource.entity({
    name: "people_custom_field_values",
    rowSchema: PeopleCustomFieldValueSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});
