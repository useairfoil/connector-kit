import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field } from "./shared";

export const WebsiteSchema = Schema.Struct({
  id: field(Schema.String, "Databuddy website ID."),
  version: field(Schema.Date, "Time the row was read from Databuddy."),
  name: field(Schema.String, "Website name."),
  domain: field(Schema.String, "Website domain."),
  is_public: field(Schema.Boolean, "Whether the dashboard is shared publicly."),
  created_at: field(Schema.DateFromString, "Time the website was added."),
})
  .pipe(Schema.encodeKeys({ is_public: "isPublic", created_at: "createdAt" }))
  .annotate({ description: "Databuddy websites the API key can read." })
  .pipe(Iceberg.identifier("id"));

export type Website = Schema.Schema.Type<typeof WebsiteSchema>;
