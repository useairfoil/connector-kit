import { ConnectorError } from "@useairfoil/connector-kit";
import { Array, Duration, Effect, Exit, Option } from "effect";

import { type LinkedInAdsClientService, statusSearch } from "../client/client";
import { AdAccountApiSchema } from "../schemas/objects";

const statuses = ["ACTIVE", "CANCELED", "DRAFT", "PENDING_DELETION", "REMOVED"];

type AdAccountItem = typeof AdAccountApiSchema.Type;

/** `LINKEDIN_ADS_ACCOUNT_IDS` as numeric IDs. None means every account. */
export const parseAccountIds = (
  value: Option.Option<string>,
): Effect.Effect<Option.Option<ReadonlyArray<string>>, ConnectorError> =>
  Option.match(value, {
    onNone: () => Effect.succeedNone,
    onSome: (value) => {
      const ids = Array.dedupe(
        value
          .split(",")
          .map((id) => id.trim().replace(/^urn:li:sponsoredAccount:/, ""))
          .filter((id) => id.length > 0),
      );
      const bad = ids.find((id) => !/^\d+$/.test(id));
      return bad === undefined
        ? Effect.succeed(ids.length === 0 ? Option.none() : Option.some(ids))
        : Effect.fail(
            new ConnectorError({
              message: `LINKEDIN_ADS_ACCOUNT_IDS must be comma-separated ad account IDs, not ${bad}`,
            }),
          );
    },
  });

/** The configured ad accounts, or every one the member can see. */
export type Accounts = Effect.Effect<ReadonlyArray<AdAccountItem>, ConnectorError>;

/** Read once an hour, so new accounts show up. A failure isn't kept. */
export const makeAccounts = (
  client: LinkedInAdsClientService,
  ids: Option.Option<ReadonlyArray<string>>,
): Effect.Effect<Accounts> =>
  Effect.cachedWithTTL(
    client
      .list(
        "ad_accounts",
        AdAccountApiSchema,
        "/adAccounts",
        [
          ["q", "search"],
          ["search", statusSearch(statuses)],
        ],
        { paging: "token", pageSize: 1000 },
      )
      .pipe(
        Effect.flatMap((all) =>
          Option.match(ids, {
            onNone: () => Effect.succeed(all),
            onSome: (ids) => {
              const missing = ids.filter((id) => !all.some((account) => String(account.id) === id));
              return missing.length === 0
                ? Effect.succeed(all.filter((account) => ids.includes(String(account.id))))
                : Effect.fail(
                    new ConnectorError({
                      message: `The member has no role on ad accounts ${missing.join(", ")}`,
                    }),
                  );
            },
          }),
        ),
      ),
    (exit) => (Exit.isSuccess(exit) ? Duration.hours(1) : Duration.zero),
  );

/** Runs `read` on every account and joins the rows. */
export const forEachAccount = <A>(
  accounts: Accounts,
  read: (account: string) => Effect.Effect<ReadonlyArray<A>, ConnectorError>,
) =>
  accounts.pipe(
    Effect.flatMap((all) => Effect.forEach(all, ({ id }) => read(String(id)))),
    Effect.map((rows) => rows.flat()),
  );

/** Runs `check` on the first account, if there is one. */
export const checkFirstAccount = (
  accounts: Accounts,
  check: (account: string) => Effect.Effect<void, ConnectorError>,
) =>
  accounts.pipe(
    Effect.flatMap((all) =>
      Option.match(Array.head(all), {
        onNone: () => Effect.void,
        onSome: ({ id }) => check(String(id)),
      }),
    ),
  );
