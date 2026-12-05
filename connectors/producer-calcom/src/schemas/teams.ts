import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

/** Fields of `/v2/me` and of organization users. */
export const UserFields = {
  id: field(Long, "User ID."),
  uuid: field(Schema.String, "User UUID."),
  username: field(Optional(Schema.String), "Cal.com username."),
  name: field(Optional(Schema.String), "Name."),
  email: field(Schema.String, "Email."),
  bio: field(Optional(Schema.String), "Bio on the profile page."),
  avatarUrl: field(Optional(Schema.String), "Link to the profile photo."),
  timeZone: field(Schema.String, "Time zone."),
  weekStart: field(Schema.String, "First day of the week, such as `Monday`."),
  timeFormat: field(Optional(Schema.Int), "Clock format: 12 or 24."),
  locale: field(Optional(Schema.String), "Language, such as `en`."),
  defaultScheduleId: field(Optional(Long), "Default schedule in `schedules`."),
  organizationId: field(Optional(Long), "Organization of the user, if any."),
  createdDate: field(Schema.optional(Timestamp), "Time the user joined. Organization users only."),
};

export const UserSchema = Schema.Struct({ ...UserFields, readAt })
  .annotate({
    description: "Users: the API key's user, or every member with organization scope.",
  })
  .pipe(Iceberg.identifier("id"));

export const TeamFields = {
  id: field(Long, "Team ID."),
  parentId: field(Optional(Long), "Organization the team belongs to, if any."),
  name: field(Schema.String, "Team name."),
  slug: field(Optional(Schema.String), "Slug in team links."),
  bio: field(Optional(Schema.String), "Team bio."),
  logoUrl: field(Optional(Schema.String), "Link to the team logo."),
  isOrganization: field(Schema.Boolean, "Whether this is the organization itself."),
  isPrivate: field(Optional(Schema.Boolean), "Whether members are hidden from the team page."),
  timeZone: field(Optional(Schema.String), "Team time zone."),
  weekStart: field(Optional(Schema.String), "First day of the week."),
  metadata: field(Schema.optionalKey(Json), "Metadata, as JSON."),
};

export const TeamSchema = Schema.Struct({ ...TeamFields, readAt })
  .annotate({
    description: "Teams: the user's teams, or every team in the organization.",
  })
  .pipe(Iceberg.identifier("id"));

export const TeamMembershipFields = {
  id: field(Long, "Membership ID."),
  userId: field(Long, "User in `users`."),
  teamId: field(Long, "Team in `teams`. The organization itself is a team too."),
  accepted: field(Schema.Boolean, "Whether the user accepted the invite."),
  role: field(Schema.String, "Role: `MEMBER`, `ADMIN` or `OWNER`."),
  user: field(
    Schema.Struct({
      email: field(Schema.String, "Email."),
      name: field(Optional(Schema.String), "Name."),
      username: field(Optional(Schema.String), "Cal.com username."),
    }),
    "The member.",
  ),
  attributes: field(
    Schema.optionalKey(Json),
    "Organization memberships only: the member's attribute values, as JSON.",
  ),
};

export const TeamMembershipSchema = Schema.Struct({
  ...TeamMembershipFields,
  readAt,
})
  .annotate({
    description: "Team memberships: who is in which team, with their role.",
  })
  .pipe(Iceberg.identifier("id"));

export type User = Schema.Schema.Type<typeof UserSchema>;
export type Team = Schema.Schema.Type<typeof TeamSchema>;
export type TeamMembership = Schema.Schema.Type<typeof TeamMembershipSchema>;
