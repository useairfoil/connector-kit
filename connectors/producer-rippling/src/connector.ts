import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { RipplingConfig } from "./manifest";

import * as RipplingClient from "./client/client";
import { manifest } from "./manifest";
import {
  makeActivityLog,
  makeAppUsers,
  makeDeviceOrders,
  makeDevices,
  makeSoftwareDeployments,
} from "./resources/it";
import {
  makeCustomObjectFields,
  makeCustomObjectRecords,
  makeCustomObjects,
  makeObjectCategories,
} from "./resources/objects";
import {
  makeBusinessPartnerGroups,
  makeBusinessPartners,
  makeBusinessStructurePaths,
  makeCompanies,
  makeCompanyLegalEntities,
  makeCompanyLegalEntityWorkers,
  makeCustomFields,
  makeDepartments,
  makeEmploymentTypes,
  makeJobCodes,
  makeJobDimensions,
  makeJobFunctions,
  makeJobPayRateExceptions,
  makeLegalEntities,
  makeLevels,
  makeLocationFactors,
  makeSupergroupMembers,
  makeSupergroups,
  makeTeams,
  makeTitles,
  makeTracks,
  makeWorkLocations,
} from "./resources/organization";
import {
  makeCandidateApplications,
  makeCandidates,
  makeHeadcountPositions,
  makeHeadcountPriorities,
  makeJobRequisitions,
} from "./resources/recruiting";
import {
  makeBills,
  makeCardTransactions,
  makeFinanceCategories,
  makeFinanceVendors,
  makeReimbursements,
} from "./resources/spend";
import {
  makeBreakPolicies,
  makeBreakTypes,
  makeKioskBadges,
  makeLeaveAccruals,
  makeLeaveBalances,
  makeLeaveRequests,
  makeLeaveTypes,
  makeSchedules,
  makeShiftAssignments,
  makeShiftInputs,
  makeTimeCards,
  makeTimeEntries,
  makeUnassignedShifts,
} from "./resources/time";
import {
  makeCompensationBandsDetails,
  makeCompensations,
  makeJobAssignmentChangeLogs,
  makeJobAssignments,
  makeJobCodeChangeLogs,
  makeJobPayRateExceptionChangeLogs,
  makeScheduledJobAssignments,
  makeUsers,
  makeWorkerTimeSplits,
  makeWorkers,
} from "./resources/workforce";

export { manifest, RipplingConfigDef } from "./manifest";
export type { RipplingConfig } from "./manifest";

export const make = Effect.fnUntraced(function* () {
  const context = { client: yield* RipplingClient.RipplingClient };

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      yield* makeCompanies(context),
      yield* makeLegalEntities(context),
      yield* makeCompanyLegalEntities(context),
      yield* makeCompanyLegalEntityWorkers(context),
      yield* makeDepartments(context),
      yield* makeTeams(context),
      yield* makeTitles(context),
      yield* makeLevels(context),
      yield* makeTracks(context),
      yield* makeJobFunctions(context),
      yield* makeEmploymentTypes(context),
      yield* makeWorkLocations(context),
      yield* makeCustomFields(context),
      yield* makeBusinessPartners(context),
      yield* makeBusinessPartnerGroups(context),
      yield* makeBusinessStructurePaths(context),
      yield* makeJobDimensions(context),
      yield* makeJobCodes(context),
      yield* makeJobPayRateExceptions(context),
      yield* makeLocationFactors(context),
      yield* makeSupergroups(context),
      yield* makeSupergroupMembers(context),
      makeWorkers(context),
      makeUsers(context),
      makeCompensations(context),
      makeCompensationBandsDetails(context),
      yield* makeJobAssignments(context),
      yield* makeScheduledJobAssignments(context),
      yield* makeWorkerTimeSplits(context),
      yield* makeJobAssignmentChangeLogs(context),
      yield* makeJobCodeChangeLogs(context),
      yield* makeJobPayRateExceptionChangeLogs(context),
      yield* makeHeadcountPositions(context),
      yield* makeHeadcountPriorities(context),
      makeJobRequisitions(context),
      makeCandidates(context),
      makeCandidateApplications(context),
      yield* makeLeaveTypes(context),
      makeLeaveRequests(context),
      makeLeaveBalances(context),
      makeLeaveAccruals(context),
      yield* makeBreakPolicies(context),
      yield* makeBreakTypes(context),
      yield* makeSchedules(context),
      yield* makeShiftInputs(context),
      yield* makeKioskBadges(context),
      makeTimeCards(context),
      makeShiftAssignments(context),
      makeUnassignedShifts(context),
      makeTimeEntries(context),
      makeDevices(context),
      makeDeviceOrders(context),
      yield* makeSoftwareDeployments(context),
      makeAppUsers(context),
      makeActivityLog(context),
      makeBills(context),
      makeCardTransactions(context),
      makeReimbursements(context),
      yield* makeFinanceCategories(context),
      yield* makeFinanceVendors(context),
      yield* makeCustomObjects(context),
      yield* makeObjectCategories(context),
      yield* makeCustomObjectFields(context),
      yield* makeCustomObjectRecords(context),
    ],
  });
});

export type RipplingConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class RipplingConnector extends Context.Service<
  RipplingConnector,
  RipplingConnectorRuntime
>()("@useairfoil/producer-rippling/RipplingConnector") {}

export const layer = (config: RipplingConfig) =>
  Layer.effect(RipplingConnector)(make().pipe(Effect.annotateLogs({ component: "rippling" }))).pipe(
    Layer.provide(RipplingClient.layer(config)),
  );

export const layerConfig = (config: Config.Wrap<RipplingConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
