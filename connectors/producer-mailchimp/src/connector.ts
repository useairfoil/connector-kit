import { Connector } from "@useairfoil/connector-kit";
import { Config, Context, Effect, Layer } from "effect";

import type { MailchimpConfig } from "./manifest";

import * as MailchimpClient from "./client/client";
import { manifest } from "./manifest";
import {
  makeAbuseReports,
  makeGrowthHistory,
  makeInterestCategories,
  makeInterests,
  makeListActivity,
  makeListEmailClients,
  makeListLocations,
  makeLists,
  makeMembers,
  makeMergeFields,
  makeSegmentMembers,
  makeSegments,
  makeSignupForms,
  makeWebhooks,
} from "./resources/audiences";
import {
  makeAutomationEmails,
  makeAutomationQueue,
  makeAutomations,
  makeRemovedSubscribers,
} from "./resources/automations";
import {
  makeCampaignFeedback,
  makeCampaignFolders,
  makeCampaignLocations,
  makeCampaignReports,
  makeCampaigns,
  makeDomainPerformance,
  makeEmailActivity,
  makeLinks,
  makeProductActivity,
  makeRecipients,
  makeUnsubscribes,
} from "./resources/campaigns";
import {
  makeFileFolders,
  makeFiles,
  makeLandingPageReports,
  makeLandingPages,
  makeSmsCampaigns,
  makeSurveyAnswers,
  makeSurveyQuestions,
  makeSurveys,
  makeTemplateFolders,
  makeTemplates,
  makeVerifiedDomains,
} from "./resources/content";
import {
  makeCartLines,
  makeCarts,
  makeConnectedSites,
  makeCustomers,
  makeOrderLines,
  makeOrders,
  makeProductImages,
  makeProductVariants,
  makeProducts,
  makePromoCodes,
  makePromoRules,
  makeStores,
} from "./resources/ecommerce";
import { makeContext } from "./resources/shared";
export { MailchimpConfigDef, manifest } from "./manifest";
export type { MailchimpConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (config: Pick<MailchimpConfig, "lookbackDays">) {
  const context = makeContext(yield* MailchimpClient.MailchimpClient, config.lookbackDays);

  return Connector.define({
    name: manifest.name,
    title: manifest.title,
    resources: [
      yield* makeLists(context),
      makeMembers(context),
      yield* makeMergeFields(context),
      yield* makeInterestCategories(context),
      yield* makeInterests(context),
      yield* makeSegments(context),
      yield* makeSegmentMembers(context),
      yield* makeSignupForms(context),
      yield* makeWebhooks(context),
      yield* makeGrowthHistory(context),
      yield* makeListActivity(context),
      yield* makeListLocations(context),
      yield* makeListEmailClients(context),
      yield* makeAbuseReports(context),
      yield* makeCampaigns(context),
      yield* makeCampaignFolders(context),
      yield* makeCampaignFeedback(context),
      yield* makeCampaignReports(context),
      makeEmailActivity(context),
      makeRecipients(context),
      makeUnsubscribes(context),
      makeLinks(context),
      makeDomainPerformance(context),
      makeCampaignLocations(context),
      makeProductActivity(context),
      yield* makeAutomations(context),
      yield* makeAutomationEmails(context),
      yield* makeAutomationQueue(context),
      yield* makeRemovedSubscribers(context),
      yield* makeTemplates(context),
      yield* makeTemplateFolders(context),
      yield* makeFiles(context),
      yield* makeFileFolders(context),
      yield* makeLandingPages(context),
      yield* makeLandingPageReports(context),
      yield* makeSurveys(context),
      yield* makeSurveyQuestions(context),
      yield* makeSurveyAnswers(context),
      yield* makeSmsCampaigns(context),
      yield* makeVerifiedDomains(context),
      yield* makeStores(context),
      yield* makeConnectedSites(context),
      yield* makeCustomers(context),
      yield* makeProducts(context),
      yield* makeProductVariants(context),
      yield* makeProductImages(context),
      yield* makeOrders(context),
      yield* makeOrderLines(context),
      yield* makeCarts(context),
      yield* makeCartLines(context),
      yield* makePromoRules(context),
      yield* makePromoCodes(context),
    ],
  });
});

export type MailchimpConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class MailchimpConnector extends Context.Service<
  MailchimpConnector,
  MailchimpConnectorRuntime
>()("@useairfoil/producer-mailchimp/MailchimpConnector") {}

export const layer = (config: MailchimpConfig) =>
  Layer.effect(MailchimpConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "mailchimp" })),
  ).pipe(Layer.provide(MailchimpClient.layer(config)));

export const layerConfig = (config: Config.Wrap<MailchimpConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
