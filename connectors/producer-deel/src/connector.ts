import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { DeelConfig } from "./manifest";

import * as DeelClient from "./client/client";
import { manifest } from "./manifest";
import {
  makeAtsApplications,
  makeAtsApplicationSources,
  makeAtsInterviewPlanStages,
  makeAtsCandidates,
  makeAtsDepartments,
  makeAtsEmploymentTypes,
  makeAtsFeedback,
  makeAtsHiringMembers,
  makeAtsInterviews,
  makeAtsJobBoards,
  makeAtsJobPostings,
  makeAtsJobs,
  makeAtsLocations,
  makeAtsOffers,
  makeAtsOpenings,
  makeAtsReasons,
  makeAtsTags,
  makeAtsTeams,
  makeVmsRequisitions,
} from "./resources/ats";
import {
  makeContractAdjustments,
  makeContractAmendments,
  makeContractCustomFieldValues,
  makeContractDetails,
  makeContractMilestones,
  makeContractTasks,
  makeEorContractAmendments,
  makeEorContractDetails,
  makeEorContractOffboarding,
  makeOffCyclePayments,
  makePaymentCycles,
} from "./resources/contracts";
import {
  makeEquityAmortizations,
  makeEquityAwards,
  makeEquityExercises,
  makeEquityExpenses,
  makeEquityGrants,
  makeEquityOptionLedgers,
  makeEquityParticipants,
  makeEquityValuations,
} from "./resources/equity";
import {
  makeAdjustmentCategories,
  makeDeelInvoices,
  makeInvoiceAdjustments,
  makeInvoices,
  makePaymentBreakdowns,
  makePayments,
  makeRefundBreakdowns,
  makeRefundStatements,
} from "./resources/finance";
import { makeImmigrationCases, makeImmigrationNotes } from "./resources/immigration";
import {
  makeContractCustomFields,
  makeDepartments,
  makeGroups,
  makeLegalEntities,
  makeManagers,
  makeOrganizations,
  makeOrganizationStructures,
  makeOrganizationTasks,
  makePeopleCustomFields,
  makeRoles,
  makeTeams,
  makeWorkerRelationTypes,
  makeWorkingLocations,
} from "./resources/organization";
import {
  makeContractTemplates,
  makeContractTerminationReasons,
  makeCountries,
  makeCurrencies,
  makeItAssets,
  makeItOrders,
  makeItPolicies,
  makeJobTitles,
  makePaymentPolicies,
  makeSeniorities,
} from "./resources/other";
import {
  makeCostCenters,
  makeGpPayslips,
  makeGrossToNet,
  makePayrollCycles,
  makePayrollGroups,
  makePayrollReports,
} from "./resources/payroll";
import {
  makeShiftRates,
  makeShifts,
  makeTimeOffEntitlements,
  makeTimeOffEvents,
  makeTimeOffPolicies,
  makeTimeOffPolicyAssignments,
  makeTimeOffs,
  makeTimesheets,
} from "./resources/time";
import {
  makeContracts,
  makeOffboarding,
  makeOnboarding,
  makePeople,
  makePeopleCustomFieldValues,
} from "./resources/workforce";
export { DeelConfigDef, manifest } from "./manifest";
export type { DeelConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (config: Pick<DeelConfig, "lookbackDays">) {
  const context = { client: yield* DeelClient.DeelClient, lookbackDays: config.lookbackDays };

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      yield* makeOrganizations(context),
      yield* makeLegalEntities(context),
      yield* makeTeams(context),
      yield* makeDepartments(context),
      yield* makeGroups(context),
      yield* makeManagers(context),
      yield* makeOrganizationStructures(context),
      yield* makeContractCustomFields(context),
      yield* makePeopleCustomFields(context),
      yield* makeOrganizationTasks(context),
      yield* makeRoles(context),
      yield* makeWorkingLocations(context),
      yield* makeWorkerRelationTypes(context),
      yield* makeContracts(context),
      yield* makePeople(context),
      yield* makeOnboarding(context),
      yield* makeOffboarding(context),
      makeTimeOffs(context),
      yield* makeTimeOffPolicies(context),
      yield* makeTimeOffPolicyAssignments(context),
      yield* makeTimesheets(context),
      yield* makeShifts(context),
      yield* makeShiftRates(context),
      yield* makeInvoices(context),
      yield* makeDeelInvoices(context),
      yield* makePayments(context),
      yield* makeRefundStatements(context),
      yield* makeInvoiceAdjustments(context),
      yield* makeAdjustmentCategories(context),
      yield* makeContractDetails(context),
      yield* makeContractAmendments(context),
      yield* makeEorContractAmendments(context),
      yield* makeEorContractDetails(context),
      yield* makeEorContractOffboarding(context),
      yield* makeContractAdjustments(context),
      yield* makeContractMilestones(context),
      yield* makeOffCyclePayments(context),
      yield* makePaymentCycles(context),
      yield* makeContractTasks(context),
      yield* makeContractCustomFieldValues(context),
      yield* makePeopleCustomFieldValues(context),
      yield* makeTimeOffEntitlements(context),
      yield* makeTimeOffEvents(context),
      yield* makeGpPayslips(context),
      yield* makeCostCenters(context),
      yield* makePayrollCycles(context),
      yield* makePayrollReports(context),
      yield* makeGrossToNet(context),
      yield* makePayrollGroups(context),
      yield* makePaymentBreakdowns(context),
      yield* makeRefundBreakdowns(context),
      makeAtsJobs(context),
      yield* makeAtsJobPostings(context),
      makeAtsApplications(context),
      makeAtsCandidates(context),
      makeAtsInterviews(context),
      makeAtsFeedback(context),
      yield* makeAtsOffers(context),
      yield* makeAtsOpenings(context),
      yield* makeAtsHiringMembers(context),
      yield* makeAtsTags(context),
      yield* makeAtsJobBoards(context),
      yield* makeAtsReasons(context),
      yield* makeAtsDepartments(context),
      yield* makeAtsLocations(context),
      yield* makeAtsTeams(context),
      yield* makeAtsEmploymentTypes(context),
      yield* makeAtsApplicationSources(context),
      yield* makeAtsInterviewPlanStages(context),
      yield* makeVmsRequisitions(context),
      yield* makeImmigrationCases(context),
      yield* makeImmigrationNotes(context),
      yield* makeEquityAwards(context),
      yield* makeEquityGrants(context),
      yield* makeEquityExercises(context),
      yield* makeEquityExpenses(context),
      yield* makeEquityAmortizations(context),
      yield* makeEquityOptionLedgers(context),
      yield* makeEquityParticipants(context),
      yield* makeEquityValuations(context),
      yield* makeItAssets(context),
      yield* makeItOrders(context),
      yield* makeItPolicies(context),
      yield* makeCountries(context),
      yield* makeCurrencies(context),
      yield* makeJobTitles(context),
      yield* makeSeniorities(context),
      yield* makeContractTemplates(context),
      yield* makePaymentPolicies(context),
      yield* makeContractTerminationReasons(context),
    ],
  });
});

export type DeelConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class DeelConnector extends Context.Service<DeelConnector, DeelConnectorRuntime>()(
  "@useairfoil/producer-deel/DeelConnector",
) {}

export const layer = (config: DeelConfig) =>
  Layer.effect(DeelConnector)(make(config).pipe(Effect.annotateLogs({ component: "deel" }))).pipe(
    Layer.provide(DeelClient.layer(config)),
  );

export const layerConfig = (config: Config.Wrap<DeelConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
