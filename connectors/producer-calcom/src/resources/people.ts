import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema } from "effect";

import {
  ContactFields,
  ContactSchema,
  ContactTagFields,
  ContactTagSchema,
} from "../schemas/contacts";
import {
  TeamMembershipFields,
  TeamMembershipSchema,
  TeamSchema,
  UserFields,
  UserSchema,
} from "../schemas/teams";
import { type ResourceContext, snapshot } from "./shared";

const UserApiSchema = Schema.Struct(UserFields);
const TeamMembershipApiSchema = Schema.Struct(TeamMembershipFields);
const ContactApiSchema = Schema.Struct(ContactFields);
const ContactTagApiSchema = Schema.Struct(ContactTagFields);

const offset = { kind: "offset", size: 250 } as const;

export const makeUsers = Effect.fnUntraced(function* ({ client, scope, orgPath }: ResourceContext) {
  const read =
    scope === "organization"
      ? orgPath("/users").pipe(
          Effect.flatMap((path) =>
            client.list(UserApiSchema, path, {
              paging: { kind: "offset", size: 1000 },
            }),
          ),
        )
      : client.one(UserApiSchema, "/v2/me").pipe(Effect.map((me) => [me]));
  return Resource.entity({
    name: "users",
    rowSchema: UserSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeTeams = Effect.fnUntraced(function* ({ teams }: ResourceContext) {
  return Resource.entity({
    name: "teams",
    rowSchema: TeamSchema,
    version: "readAt",
    ...(yield* snapshot(teams)),
  });
});

/**
 * Memberships need team admin. With user scope, a team that answers 403 is
 * skipped. Organization scope also reads the organization's own memberships,
 * which carry each member's attributes.
 */
export const makeTeamMemberships = Effect.fnUntraced(function* ({
  client,
  scope,
  orgPath,
  teams,
}: ResourceContext) {
  const read =
    scope === "organization"
      ? Effect.gen(function* () {
          const org = yield* orgPath("/memberships").pipe(
            Effect.flatMap((path) =>
              client.list(TeamMembershipApiSchema, path, { paging: offset }),
            ),
          );
          const ofTeams = yield* Effect.forEach(yield* teams, (team) =>
            orgPath(`/teams/${team.id}/memberships`).pipe(
              Effect.flatMap((path) =>
                client.list(TeamMembershipApiSchema, path, { paging: offset }),
              ),
            ),
          );
          return [...org, ...ofTeams.flat()];
        })
      : Effect.gen(function* () {
          const lists = yield* Effect.forEach(yield* teams, (team) =>
            client
              .listIfAllowed(TeamMembershipApiSchema, `/v2/teams/${team.id}/memberships`, {
                paging: offset,
              })
              .pipe(
                Effect.tap((list) =>
                  Option.isNone(list)
                    ? Effect.logWarning(
                        "Skipped team memberships: the user is not a team admin",
                      ).pipe(Effect.annotateLogs({ team: String(team.id) }))
                    : Effect.void,
                ),
              ),
          );
          return lists.flatMap((list) => Option.getOrElse(list, () => []));
        });
  return Resource.entity({
    name: "team_memberships",
    rowSchema: TeamMembershipSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

const cursor = { kind: "cursor", size: 50 } as const;

export const makeContacts = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "contacts",
    rowSchema: ContactSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(ContactApiSchema, "/v2/contacts", { paging: cursor }))),
  });
});

export const makeContactTags = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "contact_tags",
    rowSchema: ContactTagSchema,
    version: "readAt",
    ...(yield* snapshot(client.list(ContactTagApiSchema, "/v2/contacts/tags", { paging: cursor }))),
  });
});
