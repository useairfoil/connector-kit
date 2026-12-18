import { Connector, Resource } from "@useairfoil/connector-kit";
import { Config, Context, Duration, Effect, Layer } from "effect";

import type { LinkedInAdsConfig } from "./manifest";

import * as LinkedInAdsClient from "./client/client";
import { makeAccounts, parseAccountIds } from "./resources/accounts";
import { analyticsEntity, makeNames } from "./resources/analytics";
import {
  adAccounts,
  adAccountUsers,
  adSegments,
  campaignGroups,
  campaigns,
  conversions,
  creatives,
  entity,
  leadFormResponses,
  leadForms,
  posts,
} from "./resources/objects";
import {
  accountDaily,
  accountDemographics,
  accountMonthly,
  campaignConversionDaily,
  campaignDaily,
  campaignDeviceDaily,
  campaignGroupDaily,
  campaignMonthly,
  campaignPlacementDaily,
  creativeDaily,
} from "./resources/reports";
export { LinkedInAdsConfigDef, manifest } from "./manifest";
export type { LinkedInAdsConfig } from "./manifest";

export const make = Effect.fnUntraced(function* (config: LinkedInAdsConfig) {
  const client = yield* LinkedInAdsClient.LinkedInAdsClient;
  const accounts = yield* makeAccounts(client, yield* parseAccountIds(config.adAccountIds));
  const reports = { client, config, accounts };
  const names = makeNames(client);

  return Connector.define({
    name: "producer-linkedin-ads",
    title: "LinkedIn Ads",
    resources: [
      Resource.entity(adAccounts(accounts)),
      Resource.entity(entity(accounts, adAccountUsers(client))),
      Resource.entity(entity(accounts, campaignGroups(client))),
      Resource.entity(entity(accounts, campaigns(client))),
      Resource.entity(entity(accounts, creatives(client))),
      // Posts rarely change, and each read lists the creatives again.
      Resource.entity(entity(accounts, posts(client), Duration.hours(6))),
      Resource.entity(entity(accounts, conversions(client))),
      Resource.entity(entity(accounts, adSegments(client))),
      Resource.entity(entity(accounts, leadForms(client))),
      Resource.entity(leadFormResponses(client, accounts)),
      Resource.entity(analyticsEntity(reports, accountDaily)),
      Resource.entity(analyticsEntity(reports, campaignGroupDaily)),
      Resource.entity(analyticsEntity(reports, campaignDaily)),
      Resource.entity(analyticsEntity(reports, creativeDaily)),
      Resource.entity(analyticsEntity(reports, accountMonthly)),
      Resource.entity(analyticsEntity(reports, campaignMonthly)),
      Resource.entity(analyticsEntity(reports, campaignConversionDaily)),
      Resource.entity(analyticsEntity(reports, campaignDeviceDaily)),
      Resource.entity(analyticsEntity(reports, campaignPlacementDaily)),
      Resource.entity(analyticsEntity(reports, { ...accountDemographics, enrich: names })),
    ],
  });
});

export type LinkedInAdsConnectorRuntime = Effect.Success<ReturnType<typeof make>>;

export class LinkedInAdsConnector extends Context.Service<
  LinkedInAdsConnector,
  LinkedInAdsConnectorRuntime
>()("@useairfoil/producer-linkedin-ads/LinkedInAdsConnector") {}

export const layer = (config: LinkedInAdsConfig) =>
  Layer.effect(LinkedInAdsConnector)(
    make(config).pipe(Effect.annotateLogs({ component: "linkedin-ads" })),
  ).pipe(Layer.provide(LinkedInAdsClient.layer(config)));

export const layerConfig = (config: Config.Wrap<LinkedInAdsConfig>) =>
  Layer.unwrap(Config.unwrap(config).pipe(Effect.map(layer)));
