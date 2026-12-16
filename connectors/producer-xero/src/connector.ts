import { Connector, type ResourceDefinition } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer, Option, Redacted } from "effect";

import type { XeroConfig, XeroWebhookConfig } from "./manifest";

import * as XeroClient from "./client/client";
import { manifest } from "./manifest";
import {
  makeAssets,
  makeAssetSettings,
  makeAssetTypes,
  makeFileAssociations,
  makeFiles,
  makeFolders,
  makeProjects,
  makeProjectTasks,
  makeProjectTimeEntries,
  makeProjectUsers,
} from "./resources/apps";
import { makeContacts, makeInvoices } from "./resources/invoices";
import {
  makeCreditNotes,
  makeOverpayments,
  makePayments,
  makePrepayments,
} from "./resources/payments";
import {
  makeAuDeductionTypes,
  makeAuEarningsRates,
  makeAuEmployees,
  makeAuLeaveApplications,
  makeAuLeaveTypes,
  makeAuPayRuns,
  makeAuPayrollCalendars,
  makeAuPayslips,
  makeAuReimbursementTypes,
  makeAuSettings,
  makeAuSuperFunds,
  makeAuTimesheets,
} from "./resources/payroll-au";
import {
  makeNzDeductions,
  makeNzEarningsRates,
  makeNzEmployeeLeave,
  makeNzEmployeeLeaveBalances,
  makeNzEmployeeLeaveTypes,
  makeNzEmployeeOpeningBalances,
  makeNzEmployeePayTemplates,
  makeNzEmployeeTax,
  makeNzEmployeeWorkingPatterns,
  makeNzEmployees,
  makeNzLeaveTypes,
  makeNzPayRunCalendars,
  makeNzPayRuns,
  makeNzPayslips,
  makeNzReimbursements,
  makeNzSalaryAndWages,
  makeNzSettings,
  makeNzStatutoryDeductions,
  makeNzSuperannuations,
  makeNzTimesheets,
} from "./resources/payroll-nz";
import {
  makeUkBenefits,
  makeUkDeductions,
  makeUkEarningsOrders,
  makeUkEarningsRates,
  makeUkEmployeeLeave,
  makeUkEmployeeLeaveBalances,
  makeUkEmployeeLeaveTypes,
  makeUkEmployeePayTemplates,
  makeUkEmployeeTax,
  makeUkEmployees,
  makeUkLeaveTypes,
  makeUkPayRunCalendars,
  makeUkPayRuns,
  makeUkPayslips,
  makeUkReimbursements,
  makeUkSalaryAndWages,
  makeUkSettings,
  makeUkStatutoryLeaves,
  makeUkTimesheets,
} from "./resources/payroll-uk";
import { makeAttachments, makeHistory } from "./resources/records";
import {
  makeAgedReportCells,
  makeReportCells,
  makeTaxReports,
  makeTenNinetyNine,
} from "./resources/reports";
import {
  makeAccounts,
  makeBrandingThemes,
  makeBudgets,
  makeContactGroups,
  makeCurrencies,
  makeItems,
  makeOrganisation,
  makeTaxRates,
  makeTrackingCategories,
  makeUsers,
} from "./resources/settings";
import {
  makeBankTransactions,
  makeBankTransfers,
  makeBatchPayments,
  makeLinkedTransactions,
  makeManualJournals,
  makePurchaseOrders,
  makeQuotes,
  makeRepeatingInvoices,
} from "./resources/transactions";
import { webhookCategories } from "./webhook/events";
import { makeWebhookRoute } from "./webhook/route";
export { XeroConfigDef, manifest } from "./manifest";
export type { XeroConfig, XeroWebhookConfig } from "./manifest";

const build = Effect.gen(function* () {
  const client = yield* XeroClient.XeroClient;
  const contacts = makeContacts(client);
  const invoices = makeInvoices(client);
  const creditNotes = makeCreditNotes(client);
  const payments = makePayments(client);
  const overpayments = makeOverpayments(client);
  const prepayments = makePrepayments(client);

  return {
    connector: {
      name: manifest.name,
      title: manifest.title,
      resources: [
        yield* makeOrganisation(client),
        yield* makeAccounts(client),
        contacts,
        yield* makeContactGroups(client),
        invoices,
        creditNotes,
        payments,
        makeBatchPayments(client),
        overpayments,
        prepayments,
        makeBankTransactions(client),
        makeBankTransfers(client),
        makeManualJournals(client),
        makePurchaseOrders(client),
        makeQuotes(client),
        yield* makeRepeatingInvoices(client),
        yield* makeLinkedTransactions(client),
        yield* makeItems(client),
        yield* makeTaxRates(client),
        yield* makeTrackingCategories(client),
        yield* makeCurrencies(client),
        yield* makeBrandingThemes(client),
        yield* makeUsers(client),
        yield* makeBudgets(client),
        makeHistory(client),
        yield* makeAttachments(client),
        makeReportCells(client),
        yield* makeAgedReportCells(client),
        yield* makeTaxReports(client),
        makeTenNinetyNine(client),
        yield* makeAssets(client),
        yield* makeAssetTypes(client),
        yield* makeAssetSettings(client),
        yield* makeProjects(client),
        yield* makeProjectTasks(client),
        yield* makeProjectTimeEntries(client),
        yield* makeProjectUsers(client),
        yield* makeFiles(client),
        yield* makeFolders(client),
        yield* makeFileAssociations(client),
        makeAuEmployees(client),
        makeAuLeaveApplications(client),
        makeAuPayrollCalendars(client),
        makeAuPayRuns(client),
        makeAuSuperFunds(client),
        makeAuTimesheets(client),
        makeAuPayslips(client),
        yield* makeAuEarningsRates(client),
        yield* makeAuDeductionTypes(client),
        yield* makeAuLeaveTypes(client),
        yield* makeAuReimbursementTypes(client),
        yield* makeAuSettings(client),
        yield* makeUkEmployees(client),
        yield* makeUkEarningsRates(client),
        yield* makeUkDeductions(client),
        yield* makeUkLeaveTypes(client),
        yield* makeUkReimbursements(client),
        yield* makeUkPayRunCalendars(client),
        yield* makeUkPayRuns(client),
        yield* makeUkTimesheets(client),
        yield* makeUkBenefits(client),
        yield* makeUkEarningsOrders(client),
        yield* makeUkPayslips(client),
        yield* makeUkSettings(client),
        yield* makeUkEmployeeTax(client),
        yield* makeUkEmployeeLeave(client),
        yield* makeUkEmployeeLeaveBalances(client),
        yield* makeUkEmployeeLeaveTypes(client),
        yield* makeUkEmployeePayTemplates(client),
        yield* makeUkSalaryAndWages(client),
        yield* makeUkStatutoryLeaves(client),
        yield* makeNzEmployees(client),
        yield* makeNzEarningsRates(client),
        yield* makeNzDeductions(client),
        yield* makeNzLeaveTypes(client),
        yield* makeNzReimbursements(client),
        yield* makeNzPayRunCalendars(client),
        yield* makeNzPayRuns(client),
        yield* makeNzTimesheets(client),
        yield* makeNzStatutoryDeductions(client),
        yield* makeNzSuperannuations(client),
        yield* makeNzPayslips(client),
        yield* makeNzSettings(client),
        yield* makeNzEmployeeTax(client),
        yield* makeNzEmployeeLeave(client),
        yield* makeNzEmployeeLeaveBalances(client),
        yield* makeNzEmployeeLeaveTypes(client),
        yield* makeNzEmployeePayTemplates(client),
        yield* makeNzSalaryAndWages(client),
        yield* makeNzEmployeeOpeningBalances(client),
        yield* makeNzEmployeeWorkingPatterns(client),
      ],
    },
    webhooks: (config: XeroWebhookConfig) =>
      Option.toArray(config.webhookKey).map((key) =>
        makeWebhookRoute({
          key: Redacted.value(key),
          targets: new Map<string, ResourceDefinition>([
            [webhookCategories.contacts, contacts],
            [webhookCategories.invoices, invoices],
            [webhookCategories.credit_notes, creditNotes],
            [webhookCategories.payments, payments],
            [webhookCategories.overpayments, overpayments],
            [webhookCategories.prepayments, prepayments],
          ]),
        }),
      ),
  };
});

export const resources = build.pipe(Effect.map(({ connector }) => connector.resources));

export const webhooks = (config: XeroWebhookConfig) =>
  build.pipe(Effect.map((built) => built.webhooks(config)));

export const make = Effect.fnUntraced(function* (config: XeroWebhookConfig) {
  const built = yield* build;
  return Connector.define({
    ...built.connector,
    webhooks: built.webhooks(config),
  });
});

export type XeroConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class XeroConnector extends Context.Service<XeroConnector, XeroConnectorRuntime>()(
  "@useairfoil/producer-xero/XeroConnector",
) {}

export const layer = (config: XeroConfig) =>
  Layer.effect(XeroConnector)(make(config).pipe(Effect.annotateLogs({ component: "xero" }))).pipe(
    Layer.provide(XeroClient.layer(config)),
  );

export const layerConfig = (config: Config.Wrap<XeroConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
