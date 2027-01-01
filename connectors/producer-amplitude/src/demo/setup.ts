import type { Demo } from "@useairfoil/connector-kit";

import type { AnnotationCategory, Annotation } from "../schemas/annotations";
import type { Cohort } from "../schemas/cohorts";
import type {
  Deployment,
  Experiment,
  Flag,
  FlagVersion,
  Holdout,
  MutexGroup,
} from "../schemas/experiment";
import type { LookupTable } from "../schemas/lookup";
import type {
  DailySessionLength,
  DailyUsage,
  DailyUserComposition,
  EventTotal,
  RevenueLtv,
} from "../schemas/reports";
import type {
  EventCategory,
  EventProperty,
  EventType,
  GroupProperty,
  UserProperty,
} from "../schemas/taxonomy";

import { ltvMetrics } from "../schemas/reports";

/** Events the demo tracks, with their Taxonomy category and description. */
export const eventTypes = [
  ["[Amplitude] Page Viewed", null, "Page view, tracked by the browser SDK."],
  ["Sign Up", "Conversion", "A user made an account."],
  ["Create Project", null, "A user made a project."],
  ["Invite Teammate", null, "A user invited someone to their company."],
  ["Purchase", "Conversion", "A company paid for a plan."],
] as const;

export const projectId = "933450";
export const deploymentId = "272820";
export const flagId = "1712831";
export const experimentId = "1712830";
export const cohortId = "0blfw3fj";

const DAY = 86_400_000;
const owner = "maya.chen@acme.example";

const flagBase = {
  projectId,
  description: null,
  evaluationMode: "remote",
  bucketingKey: "amplitude_id",
  bucketingUnit: null,
  deployments: [deploymentId],
  rolloutPercentage: 100,
  targetSegments: JSON.stringify([]),
  parentDependencies: null,
  tags: [],
  owners: JSON.stringify([{ type: "user", id: owner }]),
  deleted: false,
  createdBy: owner,
  lastModifiedBy: owner,
} as const;

export const setupRows = ({ now }: Demo.DemoContext) => {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY);
  const days = Array.from({ length: 30 }, (_, index) =>
    daysAgo(30 - index)
      .toISOString()
      .slice(0, 10),
  );
  const release = { id: 2402n, category: "Releases" };

  const flag: Omit<Flag, "readAt"> = {
    ...flagBase,
    id: flagId,
    version: 2n,
    key: "new-export",
    name: "New export",
    description: "Turns on the new export.",
    enabled: true,
    variants: [
      { key: "on", name: "On", description: null, payload: null },
      { key: "beta", name: "Beta", description: null, payload: JSON.stringify({ batch: 500 }) },
    ],
    rolloutWeights: JSON.stringify({ on: 1, beta: 1 }),
    testers: [{ variantKey: "on", values: ["user_1000_0"] }],
    createdAt: daysAgo(20),
    lastModifiedAt: daysAgo(18),
  };
  const experiment: Omit<Experiment, "readAt"> = {
    ...flagBase,
    id: experimentId,
    version: 3n,
    key: "pricing-table",
    name: "Pricing table",
    description: "Does a simpler pricing table get more purchases?",
    enabled: true,
    variants: [
      { key: "control", name: "Control", description: null, payload: null },
      { key: "treatment", name: "Simple table", description: null, payload: null },
    ],
    rolloutWeights: JSON.stringify({ control: 1, treatment: 1 }),
    testers: [],
    createdAt: daysAgo(25),
    lastModifiedAt: daysAgo(14),
    deliveryMethod: "feature",
    experimentType: "a-b-test",
    state: "running",
    startDate: daysAgo(14),
    endDate: null,
    decision: null,
    decisionReason: null,
    rolledOutVariant: null,
    stickyBucketing: false,
  };

  return {
    event_types: eventTypes.map(
      ([event_type, category, description]): EventType => ({
        event_type,
        display_name: null,
        description,
        category: category === null ? null : { name: category },
        owner: null,
        tags: [],
        is_active: true,
        deleted: false,
        is_hidden_from_dropdowns: false,
        is_hidden_from_persona_results: false,
        is_hidden_from_pathfinder: false,
        is_hidden_from_timeline: false,
        readAt: now,
      }),
    ),
    event_categories: [
      { id: 81_022n, name: "Conversion", readAt: now },
    ] satisfies ReadonlyArray<EventCategory>,
    event_totals: eventTypes.map(
      ([name], index): EventTotal => ({
        id: BigInt(570_861_000 + index),
        name,
        display: name,
        totals: BigInt([1840, 96, 210, 140, 22][index] ?? 0),
        hidden: false,
        flow_hidden: false,
        timeline_hidden: false,
        deleted: false,
        non_active: false,
        readAt: now,
      }),
    ),
    event_properties: [
      ["", "page_path", "string"],
      ["Create Project", "template", "string"],
      ["Purchase", "plan", "string"],
      ["Purchase", "price", "number"],
    ].map(
      ([event_type, event_property, type]): EventProperty => ({
        id: `${event_type}:${event_property}`,
        event_type: event_type === "" ? null : (event_type ?? null),
        event_property: event_property ?? "",
        description: null,
        type: type ?? null,
        regex: null,
        enum_values: event_property === "plan" ? "team,business" : null,
        is_array_type: false,
        is_hidden: false,
        classifications: [],
        is_required: event_property === "plan",
        readAt: now,
      }),
    ),
    user_properties: ["country", "city", "platform", "os", "language", "gp:company", "gp:role"].map(
      (user_property): UserProperty => ({
        user_property,
        description: user_property === "gp:company" ? "Company the user belongs to." : null,
        type: "string",
        regex: null,
        enum_values: null,
        is_array_type: false,
        is_hidden: false,
        classifications: [],
        deleted: false,
        readAt: now,
      }),
    ),
    group_properties: [
      { group_type: "company", group_property: "plan" },
      { group_type: "company", group_property: "seats" },
    ].map(
      (property): GroupProperty => ({
        id: `${property.group_type}:${property.group_property}`,
        ...property,
        description: null,
        type: property.group_property === "seats" ? "number" : "string",
        regex: null,
        enum_values: null,
        is_array_type: false,
        is_hidden: false,
        classifications: [],
        readAt: now,
      }),
    ),
    annotations: [
      ["Release 2.3.0", "New export screen.", 18],
      ["Pricing page change", null, 14],
    ].map(
      ([label, details, ago], index): Annotation => ({
        id: BigInt(978_906 + index),
        start: daysAgo(Number(ago)),
        end: null,
        label: String(label),
        details: details === null ? null : String(details),
        category: release,
        chart_id: null,
        readAt: now,
      }),
    ),
    annotation_categories: [
      { ...release, readAt: now },
    ] satisfies ReadonlyArray<AnnotationCategory>,
    cohorts: [
      {
        id: cohortId,
        name: "Paying companies",
        description: "Users in a company that made a purchase.",
        type: "manual_upload",
        size: 12n,
        owners: [owner],
        viewers: [],
        published: true,
        archived: false,
        hidden: false,
        finished: true,
        is_predictive: false,
        is_official_content: false,
        createdAt: daysAgo(20),
        lastMod: daysAgo(20),
        lastComputed: daysAgo(1),
        chart_id: null,
        definition: JSON.stringify({ cohortType: "UNIQUES", conditions: [] }),
        readAt: now,
      },
    ] satisfies ReadonlyArray<Cohort>,
    lookup_tables: [
      {
        name: "plans",
        fileName: "plans.csv",
        columnHeaders: ["plan", "price", "seats"],
        keyColumnHeader: "plan",
        keyProperty: { type: "event", value: "plan", groupType: null },
        rowCount: 2n,
        sizeBytes: 64n,
        isConfigured: true,
        createdAt: daysAgo(40),
        createdBy: owner,
        lastModifiedAt: daysAgo(40),
        lastModifiedBy: owner,
        isDeleted: false,
        readAt: now,
      },
    ] satisfies ReadonlyArray<LookupTable>,
    flags: [{ ...flag, readAt: now }] satisfies ReadonlyArray<Flag>,
    experiments: [{ ...experiment, readAt: now }] satisfies ReadonlyArray<Experiment>,
    holdouts: [
      {
        id: "1712900",
        projectId,
        key: "q1-holdout",
        name: "Q1 holdout",
        description: null,
        holdoutPercentage: 5,
        variantName: "holdout",
        experiments: JSON.stringify([experimentId]),
        deleted: false,
        createdBy: owner,
        lastModifiedBy: owner,
        createdAt: daysAgo(30),
        lastModifiedAt: daysAgo(30),
        readAt: now,
      },
    ] satisfies ReadonlyArray<Holdout>,
    mutex_groups: [
      {
        id: "1712910",
        projectId,
        key: "checkout",
        name: "Checkout",
        description: null,
        slots: JSON.stringify([{ percentage: 50, experiments: [experimentId] }]),
        readAt: now,
      },
    ] satisfies ReadonlyArray<MutexGroup>,
    deployments: [
      { id: deploymentId, projectId, label: "web", deleted: false, readAt: now },
    ] satisfies ReadonlyArray<Deployment>,
    flag_versions: [
      { ...flag, version: 1n, enabled: false, lastModifiedAt: flag.createdAt },
      flag,
      { ...experiment, version: 2n, state: "planning", lastModifiedAt: daysAgo(15) },
      experiment,
    ].map(
      ({ id, version, lastModifiedAt, ...config }): FlagVersion => ({
        id: `${id}:${version}`,
        flag_id: id,
        version,
        createdAt: lastModifiedAt,
        createdBy: owner,
        config: JSON.stringify({ id, version: Number(version), ...config }),
      }),
    ),
    daily_usage: days.map(
      (date, index): DailyUsage => ({
        date,
        active_users: BigInt(40 + index * 2),
        new_users: BigInt(3 + (index % 4)),
        average_session_seconds: 412.5 - index,
        sessions_per_user: 1.8,
        readAt: now,
      }),
    ),
    daily_user_composition: days.flatMap((date, index) =>
      [
        ["country", "Germany", 14],
        ["country", "United States", 20],
        ["platform", "Web", 40],
      ].map(
        ([property, value, users]): DailyUserComposition => ({
          id: `${date}:${property}:${value}`,
          date,
          property: String(property),
          value: String(value),
          users: BigInt(Number(users) + index),
          readAt: now,
        }),
      ),
    ),
    daily_session_lengths: days.flatMap((date) =>
      [
        ["0s-3s", 4],
        ["60s-180s", 31],
        ["600s-1800s", 12],
      ].map(
        ([bucket, sessions]): DailySessionLength => ({
          id: `${date}:${bucket}`,
          date,
          bucket: String(bucket),
          sessions: BigInt(Number(sessions)),
          readAt: now,
        }),
      ),
    ),
    revenue_ltv: days.flatMap((date, index) =>
      ltvMetrics.map((metric): RevenueLtv => {
        const age = 30 - index;
        const value = { arpu: 4.2, arppu: 49, total_revenue: 196, paying_users: 4 }[metric];
        return {
          id: `${date}:${metric}`,
          date,
          metric,
          days: Array.from({ length: age }, (_, day) => value * Math.min(1, (day + 1) / 7)),
          users: 5n,
          paying: 1n,
          total_amount: 49,
          readAt: now,
        };
      }),
    ),
  };
};
