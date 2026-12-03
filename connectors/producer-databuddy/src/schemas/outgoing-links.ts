import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { anonymousId, eventFields, field, sessionId } from "./shared";

export const OutgoingLinkSchema = Schema.Struct({
  ...eventFields,
  anonymous_id: anonymousId,
  session_id: sessionId,
  href: field(Schema.String, "Link URL."),
  text: field(Schema.NullOr(Schema.String), "Link text."),
})
  .pipe(Schema.encodeKeys({ id: "row_id" }))
  .annotate({ description: "Databuddy clicks on links to other sites." })
  .pipe(Iceberg.identifier("id"));

export type OutgoingLink = Schema.Schema.Type<typeof OutgoingLinkSchema>;
