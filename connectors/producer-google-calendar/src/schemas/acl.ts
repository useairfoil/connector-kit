import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, optional, readAt } from "./shared";

export const AclRuleApiSchema = Schema.Struct({
  id: Schema.String,
  scope: Schema.Struct({ type: Schema.String, value: Schema.optional(Schema.String) }),
  role: Schema.String,
});

export const AclRuleSchema = Schema.Struct({
  id: field(Schema.String, "Calendar ID and rule ID, joined by `:`."),
  calendarId: field(Schema.String, "Calendar in `calendars`."),
  ruleId: field(Schema.String, "Google rule ID, such as user:ana@example.com."),
  scopeType: field(
    Schema.String,
    "Who the rule is for: `user`, `group`, `domain`, or `default` for everyone.",
  ),
  scopeValue: optional(Schema.String, "Email or domain. Empty for `default`."),
  role: field(
    Schema.String,
    "`none`, `freeBusyReader`, `reader`, `writerWithoutPrivateAccess`, `writer` or `owner`.",
  ),
  readAt,
  _af_deleted: field(Schema.Boolean, "Whether the rule was removed."),
})
  .annotate({
    description:
      "Sharing rules of the calendars the user owns: who can see or change each calendar.",
  })
  .pipe(Iceberg.identifier("id"));

export type AclRule = Schema.Schema.Type<typeof AclRuleSchema>;
