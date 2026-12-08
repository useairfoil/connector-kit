import { NodeServices } from "@effect/platform-node";
import { describe, expect, it } from "@effect/vitest";
import { ConnectorApp, type CursorTypes } from "@useairfoil/connector-kit";
import { FileSystemCassetteStore, VcrHttpClient } from "@useairfoil/effect-vcr";
import { ConfigProvider, Effect, Layer } from "effect";
import { FetchHttpClient } from "effect/http";
import { TestClock } from "effect/testing";
import { existsSync } from "node:fs";

import { MailchimpConnector } from "../src/index";

// To record, put a key in `.env` as MAILCHIMP_API_KEY, delete the cassette, and
// run `pnpm test:ci test/api.vcr.test.ts`. Then replace the account's emails,
// names, IPs and address with dummy values everywhere in the cassette. Member
// IDs are MD5s of the email, so replace those too.
const canRun =
  existsSync(new URL("./__cassettes__/api.vcr.test.cassette", import.meta.url)) ||
  process.env.MAILCHIMP_API_KEY !== undefined;

const connectorLayer = MailchimpConnector.layerConfig(
  MailchimpConnector.MailchimpConfigDef.config,
).pipe(
  Layer.provide(
    VcrHttpClient.layer({
      vcrName: "producer-mailchimp",
    }).pipe(
      Layer.provide(FileSystemCassetteStore.layer()),
      Layer.provide(Layer.merge(NodeServices.layer, FetchHttpClient.layer)),
    ),
  ),
  Layer.provide(
    ConfigProvider.layer(
      ConfigProvider.fromEnv().pipe(
        ConfigProvider.orElse(ConfigProvider.fromUnknown({ MAILCHIMP_API_KEY: "placeholder-us7" })),
      ),
    ),
  ),
);

// Set to the recording time, since request params come from the clock.
const now = Date.parse("2026-12-08T11:17:00.000Z");
const cutoff = "2026-12-08T11:17:00.000Z";
const since = "2026-12-08T10:17:00.000Z";

/** Checks every table, then backfills and reads changes once, and counts the rows. */
const readAll = Effect.gen(function* () {
  yield* TestClock.setTime(now);
  const built = Layer.succeedContext(yield* Layer.build(connectorLayer));
  const connector = yield* MailchimpConnector.MailchimpConnector.pipe(Effect.provide(built));
  const check = yield* ConnectorApp.check(MailchimpConnector.MailchimpConnector, built, {
    resources: connector.resources.map((resource) => resource.name),
  });
  const rows: Record<string, string> = {};
  for (const resource of connector.resources) {
    if (check[resource.name]?._tag !== "ok") continue;
    let backfilled = 0;
    let pageCursor: CursorTypes.Value | undefined;
    for (const backfill = resource.backfill; backfill !== undefined; ) {
      const page = yield* backfill.fetch({
        cutoff,
        ...(pageCursor === undefined ? {} : { pageCursor }),
      });
      backfilled += page.rows.length;
      if (!page.hasMore) break;
      pageCursor = page.nextPageCursor;
    }
    const changed = resource.changes
      ? (yield* resource.changes.fetch({ cursor: since })).rows.length
      : 0;
    rows[resource.name] = `${backfilled} backfilled, ${changed} changed`;
  }
  return { check, rows };
});

describe.skipIf(!canRun)("Mailchimp API (vcr)", () => {
  it.effect("checks every table, then backfills and reads changes", () =>
    Effect.gen(function* () {
      expect(yield* readAll).toMatchInlineSnapshot(`
        {
          "check": {
            "abuse_reports": {
              "_tag": "ok",
            },
            "automation_emails": {
              "_tag": "ok",
            },
            "automation_queue": {
              "_tag": "ok",
            },
            "automation_removed_subscribers": {
              "_tag": "ok",
            },
            "automations": {
              "_tag": "ok",
            },
            "campaign_domain_performance": {
              "_tag": "ok",
            },
            "campaign_email_activity": {
              "_tag": "ok",
            },
            "campaign_feedback": {
              "_tag": "ok",
            },
            "campaign_folders": {
              "_tag": "ok",
            },
            "campaign_links": {
              "_tag": "ok",
            },
            "campaign_locations": {
              "_tag": "ok",
            },
            "campaign_product_activity": {
              "_tag": "ok",
            },
            "campaign_recipients": {
              "_tag": "ok",
            },
            "campaign_reports": {
              "_tag": "ok",
            },
            "campaign_unsubscribes": {
              "_tag": "ok",
            },
            "campaigns": {
              "_tag": "ok",
            },
            "cart_lines": {
              "_tag": "ok",
            },
            "carts": {
              "_tag": "ok",
            },
            "connected_sites": {
              "_tag": "ok",
            },
            "customers": {
              "_tag": "ok",
            },
            "file_folders": {
              "_tag": "ok",
            },
            "files": {
              "_tag": "ok",
            },
            "interest_categories": {
              "_tag": "ok",
            },
            "interests": {
              "_tag": "ok",
            },
            "landing_page_reports": {
              "_tag": "ok",
            },
            "landing_pages": {
              "_tag": "ok",
            },
            "list_activity": {
              "_tag": "ok",
            },
            "list_email_clients": {
              "_tag": "ok",
            },
            "list_growth_history": {
              "_tag": "ok",
            },
            "list_locations": {
              "_tag": "ok",
            },
            "list_members": {
              "_tag": "ok",
            },
            "list_webhooks": {
              "_tag": "ok",
            },
            "lists": {
              "_tag": "ok",
            },
            "merge_fields": {
              "_tag": "ok",
            },
            "order_lines": {
              "_tag": "ok",
            },
            "orders": {
              "_tag": "ok",
            },
            "product_images": {
              "_tag": "ok",
            },
            "product_variants": {
              "_tag": "ok",
            },
            "products": {
              "_tag": "ok",
            },
            "promo_codes": {
              "_tag": "ok",
            },
            "promo_rules": {
              "_tag": "ok",
            },
            "segment_members": {
              "_tag": "ok",
            },
            "segments": {
              "_tag": "ok",
            },
            "signup_forms": {
              "_tag": "ok",
            },
            "sms_campaigns": {
              "_tag": "ok",
            },
            "stores": {
              "_tag": "ok",
            },
            "survey_answers": {
              "_tag": "ok",
            },
            "survey_questions": {
              "_tag": "ok",
            },
            "surveys": {
              "_tag": "ok",
            },
            "template_folders": {
              "_tag": "ok",
            },
            "templates": {
              "_tag": "ok",
            },
            "verified_domains": {
              "_tag": "ok",
            },
          },
          "rows": {
            "abuse_reports": "0 backfilled, 0 changed",
            "automation_emails": "0 backfilled, 0 changed",
            "automation_queue": "0 backfilled, 0 changed",
            "automation_removed_subscribers": "0 backfilled, 0 changed",
            "automations": "0 backfilled, 0 changed",
            "campaign_domain_performance": "0 backfilled, 0 changed",
            "campaign_email_activity": "0 backfilled, 0 changed",
            "campaign_feedback": "0 backfilled, 1 changed",
            "campaign_folders": "0 backfilled, 1 changed",
            "campaign_links": "0 backfilled, 0 changed",
            "campaign_locations": "0 backfilled, 0 changed",
            "campaign_product_activity": "0 backfilled, 0 changed",
            "campaign_recipients": "0 backfilled, 0 changed",
            "campaign_reports": "0 backfilled, 0 changed",
            "campaign_unsubscribes": "0 backfilled, 0 changed",
            "campaigns": "0 backfilled, 1 changed",
            "cart_lines": "0 backfilled, 1 changed",
            "carts": "0 backfilled, 1 changed",
            "connected_sites": "0 backfilled, 1 changed",
            "customers": "0 backfilled, 1 changed",
            "file_folders": "0 backfilled, 1 changed",
            "files": "0 backfilled, 1 changed",
            "interest_categories": "0 backfilled, 1 changed",
            "interests": "0 backfilled, 2 changed",
            "landing_page_reports": "0 backfilled, 0 changed",
            "landing_pages": "0 backfilled, 1 changed",
            "list_activity": "0 backfilled, 1 changed",
            "list_email_clients": "0 backfilled, 0 changed",
            "list_growth_history": "0 backfilled, 0 changed",
            "list_locations": "0 backfilled, 0 changed",
            "list_members": "4 backfilled, 4 changed",
            "list_webhooks": "0 backfilled, 0 changed",
            "lists": "0 backfilled, 1 changed",
            "merge_fields": "0 backfilled, 6 changed",
            "order_lines": "0 backfilled, 2 changed",
            "orders": "0 backfilled, 1 changed",
            "product_images": "0 backfilled, 2 changed",
            "product_variants": "0 backfilled, 3 changed",
            "products": "0 backfilled, 2 changed",
            "promo_codes": "0 backfilled, 1 changed",
            "promo_rules": "0 backfilled, 1 changed",
            "segment_members": "0 backfilled, 6 changed",
            "segments": "0 backfilled, 2 changed",
            "signup_forms": "0 backfilled, 1 changed",
            "sms_campaigns": "0 backfilled, 0 changed",
            "stores": "0 backfilled, 1 changed",
            "survey_answers": "0 backfilled, 0 changed",
            "survey_questions": "0 backfilled, 0 changed",
            "surveys": "0 backfilled, 0 changed",
            "template_folders": "0 backfilled, 1 changed",
            "templates": "0 backfilled, 120 changed",
            "verified_domains": "0 backfilled, 1 changed",
          },
        }
      `);
    }),
  );
});
