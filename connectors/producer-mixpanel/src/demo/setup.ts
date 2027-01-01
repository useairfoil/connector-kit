import type { Demo } from "@useairfoil/connector-kit";

import type { Annotation, AnnotationTag } from "../schemas/annotations";
import type { Cohort } from "../schemas/cohorts";
import type { Experiment, FeatureFlag } from "../schemas/experiments";
import type { LookupTable, WarehouseImport } from "../schemas/imports";
import type { DataDefinition, DataDefinitionTag } from "../schemas/lexicon";

/** Event names the demo tracks, with their Lexicon descriptions. */
export const eventNames = [
  ["$mp_web_page_view", "Page view, tracked by the web SDK."],
  ["Sign Up", "A user made an account."],
  ["Create Project", "A user made a project."],
  ["Invite Teammate", "A user invited someone to their company."],
  ["Upgrade Plan", "A company moved to a paid plan."],
] as const;

/** Saved cohorts. Each group adds its users to the ones they match. */
export const cohorts = [
  { id: 4_811_203n, name: "Active last 7 days", description: "Did any event in the last 7 days." },
  { id: 4_811_219n, name: "Paying companies", description: "Users in a company on a paid plan." },
  { id: 4_811_247n, name: "New signups", description: "" },
] as const;

const DAY = 86_400_000;

export const setupRows = ({ now }: Demo.DemoContext) => {
  const daysAgo = (days: number) => new Date(now.getTime() - days * DAY);
  const creator = { id: 7_301_884n, first_name: "Maya", last_name: "Chen" };
  const owner = { type: "user", id: "7301884", display_name: "Maya Chen", resolved: true };
  const releaseTag = { id: 51_022n, name: "release" };
  const flagFields = {
    tags: ["onboarding"],
    created: daysAgo(40),
    creator_id: creator.id,
    creator_name: "Maya Chen",
    creator_email: "maya.chen@acme.example",
    last_modified_by_id: creator.id,
    last_modified_by_name: "Maya Chen",
    last_modified_by_email: "maya.chen@acme.example",
    deleted: null,
    readAt: now,
  };

  return {
    cohorts: cohorts.map(
      (cohort, index): Cohort => ({
        ...cohort,
        count: BigInt(120 + index * 45),
        is_visible: 1,
        created: daysAgo(90 - index * 20)
          .toISOString()
          .replace("T", " ")
          .slice(0, 19),
        readAt: now,
      }),
    ),
    annotations: [
      ["Launched new onboarding", 21],
      ["Pricing page redesign", 9],
      ["Outage: export API", 3],
    ].map(
      ([description, days], index): Annotation => ({
        id: BigInt(902_114 + index),
        date: daysAgo(Number(days)).toISOString().replace("T", " ").slice(0, 19),
        description: String(description),
        user: creator,
        tags: index < 2 ? [releaseTag] : [],
        readAt: now,
      }),
    ),
    annotation_tags: [
      { ...releaseTag, has_annotations: true, readAt: now },
      { id: 51_023n, name: "incident", has_annotations: false, readAt: now },
    ] satisfies ReadonlyArray<AnnotationTag>,
    data_definitions: eventNames.map(
      ([name, description], index): DataDefinition => ({
        id: `evt_${(5_120_400 + index).toString(36)}`,
        type: "event",
        name,
        display_name: name === "$mp_web_page_view" ? "Page View" : null,
        description,
        tags: name === "Upgrade Plan" ? ["revenue"] : [],
        owners: [owner],
        hidden: false,
        blocked: false,
        verified: index < 3,
        last_verified_at: index < 3 ? daysAgo(30) : null,
        last_verified_by:
          index < 3 ? { type: "user", id: owner.id, display_name: owner.display_name } : null,
        merged_into: null,
        created_at: daysAgo(120),
        updated_at: daysAgo(30 - index),
        first_tracked_at: daysAgo(180),
        readAt: now,
      }),
    ),
    data_definition_tags: [
      { id: "tag_rev", name: "revenue", entity_count: 1n, readAt: now },
    ] satisfies ReadonlyArray<DataDefinitionTag>,
    feature_flags: [
      {
        ...flagFields,
        id: "6f1c2a4e-8b3d-4c1e-9a77-2f5d0b8e4c31",
        key: "new-onboarding",
        name: "New onboarding",
        modified: daysAgo(21),
        status: "enabled",
        context: "distinct_id",
        data_group_id: null,
        experiment_id: "9d2e7c10-3a5b-4f8e-b1c6-7e0a4d9f2b58",
        is_experiment_active: true,
        serving_method: "server",
        ruleset: JSON.stringify({
          variants: [
            { key: "control", split: 0.5 },
            { key: "checklist", split: 0.5 },
          ],
          rollout: [{ rollout_percentage: 1 }],
        }),
        enabled_at: daysAgo(21),
      },
    ] satisfies ReadonlyArray<FeatureFlag>,
    experiments: [
      {
        ...flagFields,
        id: "9d2e7c10-3a5b-4f8e-b1c6-7e0a4d9f2b58",
        name: "Onboarding checklist",
        modified: daysAgo(2),
        description: "Does a checklist get more teams to create a project?",
        hypothesis: "Create Project rate goes up by 10%.",
        status: "active",
        variants: JSON.stringify([{ key: "control" }, { key: "checklist" }]),
        metrics: JSON.stringify([{ event: "Create Project", type: "conversion" }]),
        settings: JSON.stringify({ confidence_level: 0.95 }),
        results_cache: JSON.stringify({}),
        start_date: daysAgo(21).toISOString().slice(0, 10),
        end_date: null,
        feature_flag: JSON.stringify({ key: "new-onboarding" }),
      },
    ] satisfies ReadonlyArray<Experiment>,
    lookup_tables: [
      { id: "55b4fb2b-e8de-466c-930f-8b36640b9b5e", name: "Plans", readAt: now },
    ] satisfies ReadonlyArray<LookupTable>,
    warehouse_imports: [
      {
        id: 330_114n,
        import_type: "people",
        sync_mode: "mirror",
        created: daysAgo(60),
        creator_id: creator.id,
        creator_name: "Maya Chen",
        creator_email: "maya.chen@acme.example",
        warehouse_source_id: 88_201n,
        table_params: JSON.stringify({ table: "analytics.users", user_id_column: "user_id" }),
        paused: false,
        run_every: 3_600_000_000_000n,
        last_dispatch: BigInt(Math.floor(now.getTime() / 1000) - 1_800),
        is_deleted: false,
        readAt: now,
      },
    ] satisfies ReadonlyArray<WarehouseImport>,
  };
};
