import { ConnectorError, Cursor, Fetch, type Identified } from "@useairfoil/connector-kit";
import { Array, DateTime, Duration, Effect, Option, Schema } from "effect";

import {
  accountUrn,
  type LinkedInAdsClientService,
  type ListOptions,
  type Query,
  restliList,
  statusSearch,
} from "../client/client";
import {
  AdAccountSchema,
  AdAccountUserApiSchema,
  AdAccountUserSchema,
  AdSegmentApiSchema,
  AdSegmentSchema,
  CampaignApiSchema,
  CampaignGroupApiSchema,
  CampaignGroupSchema,
  CampaignSchema,
  ConversionApiSchema,
  ConversionSchema,
  CreativeApiSchema,
  CreativeSchema,
  LeadFormApiSchema,
  LeadFormResponseApiSchema,
  LeadFormResponseSchema,
  LeadFormSchema,
  PostApiSchema,
  PostSchema,
} from "../schemas/objects";
import { urn } from "../schemas/shared";
import { type Accounts, checkFirstAccount, forEachAccount } from "./accounts";

// There is no changed-since filter, so changes read every object again.
const changesInterval = Duration.hours(1);

const groupStatuses = [
  "ACTIVE",
  "PAUSED",
  "ARCHIVED",
  "CANCELED",
  "DRAFT",
  "PENDING_DELETION",
  "REMOVED",
];
const campaignStatuses = [...groupStatuses, "COMPLETED"];
const creativeStatuses = groupStatuses;

/** One finder read per ad account. */
type ListSpec<A, Row extends object> = {
  readonly item: Schema.Decoder<A>;
  readonly path: (account: string) => string;
  readonly query: (account: string) => Query;
  readonly options: ListOptions;
  readonly toRow: (item: A, version: Date) => Row;
};

type Entity<Row extends object> = {
  readonly name: string;
  readonly rowSchema: Schema.Decoder<Row> & Identified<"id">;
  /** Every row of one account. */
  readonly read: (account: string) => Effect.Effect<ReadonlyArray<Row>, ConnectorError>;
  /** A small read-only call on one account. */
  readonly check: (account: string) => Effect.Effect<void, ConnectorError>;
};

/** The spec's items for one account. `onePage` reads one item, for checks. */
const listItems = <A, Row extends object>(
  client: LinkedInAdsClientService,
  name: string,
  spec: ListSpec<A, Row>,
  account: string,
  onePage: boolean,
) =>
  client.list(name, spec.item, spec.path(account), spec.query(account), {
    ...spec.options,
    ...(onePage ? { onePage, pageSize: 1 } : {}),
  });

const fromList = <A, Row extends object>(
  client: LinkedInAdsClientService,
  name: string,
  rowSchema: Schema.Decoder<Row> & Identified<"id">,
  spec: ListSpec<A, Row>,
): Entity<Row> => ({
  name,
  rowSchema,
  read: (account) =>
    Effect.all([listItems(client, name, spec, account, false), DateTime.nowAsDate]).pipe(
      Effect.map(([items, version]) => items.map((item) => spec.toRow(item, version))),
    ),
  check: (account) => listItems(client, name, spec, account, true).pipe(Effect.asVoid),
});

/**
 * Backfill reads one account per page. Changes read every account again each
 * hour. Accounts come from `accounts`, read again every hour.
 */
export const entity = <Row extends object>(
  accounts: Accounts,
  spec: Entity<Row>,
  interval = changesInterval,
) => ({
  name: spec.name,
  rowSchema: spec.rowSchema,
  version: "version" as const,
  check: checkFirstAccount(accounts, spec.check),
  backfill: Fetch.page({
    pageCursor: Cursor.number(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor }) =>
      Effect.gen(function* () {
        const all = yield* accounts;
        const index = typeof pageCursor === "number" ? pageCursor : 0;
        const account = all[index];
        if (account === undefined) return { rows: [], hasMore: false };

        const rows = yield* spec.read(String(account.id));
        return index + 1 < all.length
          ? { rows, hasMore: true, nextPageCursor: index + 1 }
          : { rows, hasMore: false };
      }),
  }),
  changes: Fetch.changes({
    cursor: Cursor.isoDateTime(),
    interval,
    fetch: () =>
      Effect.all([forEachAccount(accounts, spec.read), DateTime.now]).pipe(
        Effect.map(([rows, now]) => ({ rows, cursor: DateTime.formatIso(now) })),
      ),
  }),
});

/** `ad_accounts` comes from the account list itself. */
export const adAccounts = (accounts: Accounts) =>
  entity(accounts, {
    name: "ad_accounts",
    rowSchema: AdAccountSchema,
    read: (account) =>
      Effect.all([accounts, DateTime.nowAsDate]).pipe(
        Effect.map(([all, version]) =>
          all
            .filter(({ id }) => String(id) === account)
            .map(({ id, ...item }) => ({ ...item, id: urn("sponsoredAccount", id), version })),
        ),
      ),
    check: () => Effect.void,
  });

export const adAccountUsers = (client: LinkedInAdsClientService) =>
  fromList(client, "ad_account_users", AdAccountUserSchema, {
    item: AdAccountUserApiSchema,
    path: () => "/adAccountUsers",
    query: (account) => [
      ["q", "accounts"],
      ["accounts", accountUrn(account)],
    ],
    options: { paging: "offset", pageSize: 100 },
    toRow: (item, version) => ({ ...item, id: `${item.account}:${item.user}`, version }),
  });

export const campaignGroups = (client: LinkedInAdsClientService) =>
  fromList(client, "campaign_groups", CampaignGroupSchema, {
    item: CampaignGroupApiSchema,
    path: (account) => `/adAccounts/${account}/adCampaignGroups`,
    query: () => [
      ["q", "search"],
      ["search", statusSearch(groupStatuses)],
    ],
    options: { paging: "token", pageSize: 1000 },
    toRow: ({ id, ...item }, version) => ({
      ...item,
      id: urn("sponsoredCampaignGroup", id),
      version,
    }),
  });

export const campaigns = (client: LinkedInAdsClientService) =>
  fromList(client, "campaigns", CampaignSchema, {
    item: CampaignApiSchema,
    path: (account) => `/adAccounts/${account}/adCampaigns`,
    query: () => [
      ["q", "search"],
      ["search", statusSearch(campaignStatuses)],
    ],
    options: { paging: "token", pageSize: 1000 },
    toRow: ({ id, ...item }, version) => ({ ...item, id: urn("sponsoredCampaign", id), version }),
  });

/** Where the ad's post or InMail is, across LinkedIn's content shapes. */
const ContentReferenceSchema = Schema.Struct({
  reference: Schema.optional(Schema.String),
  standardUpdateAd: Schema.optional(Schema.Struct({ reference: Schema.String })),
  videoAd: Schema.optional(Schema.Struct({ reference: Schema.String })),
  eventAd: Schema.optional(Schema.Struct({ post: Schema.String })),
});

const contentReference = (content: unknown) =>
  Option.match(Schema.decodeUnknownOption(ContentReferenceSchema)(content), {
    onNone: () => undefined,
    onSome: (refs) =>
      refs.reference ??
      refs.standardUpdateAd?.reference ??
      refs.videoAd?.reference ??
      refs.eventAd?.post,
  });

const creativeList: ListSpec<typeof CreativeApiSchema.Type, typeof CreativeSchema.Type> = {
  item: CreativeApiSchema,
  path: (account) => `/adAccounts/${account}/creatives`,
  query: () => [
    ["q", "criteria"],
    ["intendedStatuses", restliList(creativeStatuses)],
    ["sortOrder", "ASCENDING"],
  ],
  options: { paging: "token", pageSize: 100, headers: { "X-RestLi-Method": "FINDER" } },
  toRow: ({ content, ...item }, version) => ({
    ...item,
    version,
    contentReference: contentReference(content),
    content: content === undefined ? undefined : JSON.stringify(content),
  }),
};

export const creatives = (client: LinkedInAdsClientService) =>
  fromList(client, "creatives", CreativeSchema, creativeList);

const PostBatchSchema = Schema.Struct({
  results: Schema.Record(Schema.String, PostApiSchema),
  statuses: Schema.optional(Schema.Record(Schema.String, Schema.Number)),
});

// Encoded URNs are about 45 characters. LinkedIn refuses query strings over 4 KB.
const postBatchSize = 50;

/**
 * The posts our creatives show. Posts can only be read by ID, so this reads
 * the account's creatives first. A missing post is skipped; no access fails.
 */
export const posts = (client: LinkedInAdsClientService): Entity<typeof PostSchema.Type> => {
  const byIds = (ids: ReadonlyArray<string>) =>
    client
      .get("posts", PostBatchSchema, "/posts", [["ids", restliList(ids.map(encodeURIComponent))]], {
        "X-RestLi-Method": "BATCH_GET",
      })
      .pipe(
        Effect.flatMap(({ results, statuses = {} }) => {
          const denied = Object.entries(statuses).find(
            ([, status]) => status === 401 || status === 403,
          );
          return denied === undefined
            ? Effect.succeed(Object.values(results))
            : Effect.fail(
                new ConnectorError({
                  message: `LinkedIn returned ${denied[1]} for post ${denied[0]}. Posts need the r_organization_social scope and a page role.`,
                }),
              );
        }),
      );

  const postIds = (account: string, onePage: boolean) =>
    listItems(client, "posts", creativeList, account, onePage).pipe(
      Effect.map((items) =>
        Array.dedupe(
          items
            .map(({ content }) => contentReference(content))
            .filter((ref): ref is string => /^urn:li:(share|ugcPost):/.test(ref ?? "")),
        ),
      ),
    );

  return {
    name: "posts",
    rowSchema: PostSchema,
    read: (account) =>
      Effect.gen(function* () {
        const ids = yield* postIds(account, false);
        const items = yield* Effect.forEach(Array.chunksOf(ids, postBatchSize), byIds);
        const version = yield* DateTime.nowAsDate;
        return items.flat().map((item) => ({ ...item, version }));
      }),
    check: (account) =>
      postIds(account, true).pipe(
        Effect.flatMap((ids) => (ids.length === 0 ? Effect.void : byIds(ids).pipe(Effect.asVoid))),
      ),
  };
};

export const conversions = (client: LinkedInAdsClientService) =>
  fromList(client, "conversions", ConversionSchema, {
    item: ConversionApiSchema,
    path: () => "/conversions",
    query: (account) => [
      ["q", "account"],
      ["account", accountUrn(account)],
    ],
    options: { paging: "offset", pageSize: 100 },
    toRow: ({ id, ...item }, version) => ({
      ...item,
      id: `urn:lla:llaPartnerConversion:${id}`,
      version,
    }),
  });

export const adSegments = (client: LinkedInAdsClientService) =>
  fromList(client, "ad_segments", AdSegmentSchema, {
    item: AdSegmentApiSchema,
    path: () => "/adSegments",
    query: (account) => [
      ["q", "accounts"],
      ["accounts", restliList([accountUrn(account)])],
    ],
    options: { paging: "offset", pageSize: 100 },
    toRow: ({ id, ...item }, version) => ({ ...item, id: urn("adSegment", id), version }),
  });

const owner = (account: string) => `(sponsoredAccount:${accountUrn(account)})`;

export const leadForms = (client: LinkedInAdsClientService) =>
  fromList(client, "lead_forms", LeadFormSchema, {
    item: LeadFormApiSchema,
    path: () => "/leadForms",
    query: (account) => [
      ["q", "owner"],
      ["owner", owner(account)],
    ],
    options: { paging: "offset", pageSize: 100 },
    toRow: ({ id, ...item }, version) => ({ ...item, id: urn("leadGenForm", id), version }),
  });

/** Ad leads. `submittedAfter` reads only leads sent since then. */
const leadQuery = (account: string, submittedAfter?: DateTime.Utc): Query => [
  ["q", "owner"],
  ["owner", owner(account)],
  ["leadType", "(leadType:SPONSORED)"],
  ...(submittedAfter === undefined
    ? []
    : [["submittedAtTimeRange", `(start:${DateTime.toEpochMillis(submittedAfter)})`] as const]),
];

const leadSpec = (
  submittedAfter?: DateTime.Utc,
): ListSpec<typeof LeadFormResponseApiSchema.Type, typeof LeadFormResponseSchema.Type> => ({
  item: LeadFormResponseApiSchema,
  path: () => "/leadFormResponses",
  query: (account) => leadQuery(account, submittedAfter),
  options: { paging: "offset", pageSize: 100 },
  toRow: (item, version) => ({ ...item, version }),
});

// Leads can arrive a little after their submit time.
const leadOverlap = Duration.hours(1);

/**
 * Backfill reads every lead. A lead doesn't change after it is sent, so changes
 * read only new ones.
 */
export const leadFormResponses = (client: LinkedInAdsClientService, accounts: Accounts) => {
  const all = fromList(client, "lead_form_responses", LeadFormResponseSchema, leadSpec());
  return {
    ...entity(accounts, all),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* DateTime.now;
          const since = DateTime.subtractDuration(
            yield* Schema.decodeUnknownEffect(Schema.DateTimeUtcFromString)(String(cursor)).pipe(
              Effect.mapError(
                (cause) => new ConnectorError({ message: "Invalid lead cursor", cause }),
              ),
            ),
            leadOverlap,
          );
          const recent = fromList(
            client,
            "lead_form_responses",
            LeadFormResponseSchema,
            leadSpec(since),
          );
          const rows = yield* forEachAccount(accounts, recent.read);
          return { rows, cursor: DateTime.formatIso(now) };
        }),
    }),
  };
};
