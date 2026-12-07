import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import {
  EquityAmortizationFields,
  EquityAmortizationSchema,
  EquityAwardFields,
  EquityAwardSchema,
  EquityExerciseFields,
  EquityExerciseSchema,
  EquityExpenseFields,
  EquityExpenseSchema,
  EquityGrantFields,
  EquityGrantSchema,
  EquityOptionLedgerFields,
  EquityOptionLedgerSchema,
  EquityParticipantFields,
  EquityParticipantSchema,
  EquityValuationFields,
  EquityValuationSchema,
} from "../schemas/equity";
import { type ResourceContext, snapshot } from "./shared";

export const makeEquityAwards = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_awards",
    rowSchema: EquityAwardSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityAwardFields), "/equity-awards", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeEquityGrants = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_grants",
    rowSchema: EquityGrantSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityGrantFields), "/equity-grants", {
        paging: { kind: "offset", size: 200 },
      }),
    )),
  });
});

export const makeEquityExercises = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_exercises",
    rowSchema: EquityExerciseSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityExerciseFields), "/equity-exercises", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeEquityExpenses = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_expenses",
    rowSchema: EquityExpenseSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityExpenseFields), "/equity-expenses", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeEquityAmortizations = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_amortizations",
    rowSchema: EquityAmortizationSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityAmortizationFields), "/equity-amortizations", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeEquityOptionLedgers = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_option_ledger",
    rowSchema: EquityOptionLedgerSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityOptionLedgerFields), "/equity-option-ledger", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeEquityParticipants = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_participants",
    rowSchema: EquityParticipantSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityParticipantFields), "/equity-participants", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});

export const makeEquityValuations = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "equity_valuations",
    rowSchema: EquityValuationSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(EquityValuationFields), "/equity-valuations", {
        paging: { kind: "cursor", size: 100 },
      }),
    )),
  });
});
