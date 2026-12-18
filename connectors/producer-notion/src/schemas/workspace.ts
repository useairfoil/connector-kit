import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Optional, snapshotReadAt } from "./shared";

export const UserApi = Schema.Struct({
  id: field(Schema.String, "User ID."),
  type: field(Schema.String, "`person` or `bot`."),
  name: field(Optional(Schema.String), "Name. Empty when the person set none."),
  avatar_url: field(Optional(Schema.String), "Avatar image URL."),
  person: field(
    Optional(
      Schema.Struct({
        email: field(Optional(Schema.String), "Email. Needs the email user capability."),
        email_verified: field(Optional(Schema.Boolean), "Whether Notion verified the email."),
      }),
    ),
    "Person details. Empty for bots.",
  ),
  agent_id: field(Optional(Schema.String), "Custom Agent in `agents` this bot acts for."),
});

export const UserSchema = Schema.Struct({ ...UserApi.fields, readAt: snapshotReadAt })
  .annotate({ description: "Members and bots of the workspace. Guests are not listed." })
  .pipe(Iceberg.identifier("id"));

export const CustomEmojiApi = Schema.Struct({
  id: field(Schema.String, "Custom emoji ID."),
  name: field(Schema.String, "Name."),
  url: field(Schema.String, "Image URL."),
});

export const CustomEmojiSchema = Schema.Struct({ ...CustomEmojiApi.fields, readAt: snapshotReadAt })
  .annotate({ description: "Custom emojis of the workspace." })
  .pipe(Iceberg.identifier("id"));
