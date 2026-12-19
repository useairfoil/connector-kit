import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { MixpanelClientService } from "../client/client";

import { CohortFields, CohortMemberSchema, CohortSchema } from "../schemas/cohorts";
import { GroupProfileSchema, UserProfileSchema } from "../schemas/profiles";
import { text, toProperties } from "../schemas/shared";
import { engageSnapshot, hourly, readEngage, snapshot } from "./shared";

const profileFields = (properties: Readonly<Record<string, Schema.Json>>, readAt: Date) => ({
  email: text(properties.$email),
  name: text(properties.$name),
  created: text(properties.$created),
  last_seen: text(properties.$last_seen),
  properties: toProperties(properties),
  readAt,
});

// The check reads one page, but asks for no properties.
const checkEngage = (client: MixpanelClientService, form: Record<string, string>) =>
  readEngage(client, { ...form, output_properties: "[]" }).pipe(Effect.asVoid);

export const makeUserProfiles = (client: MixpanelClientService) =>
  Resource.entity({
    name: "user_profiles",
    rowSchema: UserProfileSchema,
    version: "readAt",
    check: checkEngage(client, {}),
    changes: engageSnapshot({
      client,
      targets: Effect.succeed([""]),
      form: () => ({}),
      toRows: (_, page, readAt) =>
        page.results.map((profile) => ({
          distinct_id: profile.$distinct_id,
          ...profileFields(profile.$properties, readAt),
        })),
    }),
  });

export const makeGroupProfiles = (client: MixpanelClientService, groupIds: ReadonlyArray<string>) =>
  Resource.entity({
    name: "group_profiles",
    rowSchema: GroupProfileSchema,
    version: "readAt",
    check: Effect.forEach(groupIds, (id) => checkEngage(client, { data_group_id: id }), {
      discard: true,
    }),
    changes: engageSnapshot({
      client,
      targets: Effect.succeed(groupIds),
      form: (id) => ({ data_group_id: id }),
      toRows: (groupKey, page, readAt) =>
        page.results.map((profile) => ({
          id: `${groupKey}:${profile.$distinct_id}`,
          data_group_id: groupKey,
          group_id: profile.$distinct_id,
          ...profileFields(profile.$properties, readAt),
        })),
    }),
  });

const listCohorts = (client: MixpanelClientService) =>
  client.json(Schema.Array(Schema.Struct(CohortFields)), {
    api: "query",
    path: "/cohorts/list",
    form: {},
  });

export const makeCohorts = Effect.fnUntraced(function* (client: MixpanelClientService) {
  return Resource.entity({
    name: "cohorts",
    rowSchema: CohortSchema,
    version: "readAt",
    ...(yield* snapshot(listCohorts(client), hourly)),
  });
});

export const makeCohortMembers = (client: MixpanelClientService) =>
  Resource.entity({
    name: "cohort_members",
    rowSchema: CohortMemberSchema,
    version: "readAt",
    check: listCohorts(client).pipe(Effect.asVoid),
    changes: engageSnapshot({
      client,
      targets: listCohorts(client).pipe(
        Effect.map((cohorts) => cohorts.map((cohort) => String(cohort.id))),
      ),
      form: (id) => ({
        filter_by_cohort: JSON.stringify({ id: Number(id) }),
        output_properties: "[]",
      }),
      toRows: (id, page, readAt) =>
        page.results.map((member) => ({
          id: `${id}:${member.$distinct_id}`,
          cohort_id: BigInt(id),
          distinct_id: member.$distinct_id,
          readAt,
        })),
    }),
  });
