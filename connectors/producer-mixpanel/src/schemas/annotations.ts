import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Long, readAt, TagSchema } from "./shared";

export const AnnotationFields = {
  id: field(Long, "Annotation ID."),
  date: field(Schema.String, "Time it marks, as `YYYY-MM-DD HH:mm:ss` in project time."),
  description: field(Schema.String, "Text shown on reports."),
  user: field(
    Schema.Struct({
      id: field(Long, "User ID."),
      first_name: field(Schema.String, "First name."),
      last_name: field(Schema.String, "Last name."),
    }),
    "Who made it.",
  ),
  tags: field(Schema.Array(TagSchema), "Tags."),
};

export const AnnotationSchema = Schema.Struct({ ...AnnotationFields, readAt })
  .annotate({
    description:
      "Notes tied to a date on reports. A note whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type Annotation = Schema.Schema.Type<typeof AnnotationSchema>;

export const AnnotationTagFields = {
  id: field(Long, "Tag ID."),
  name: field(Schema.String, "Name."),
  has_annotations: field(Schema.Boolean, "Whether any annotation has the tag."),
};

export const AnnotationTagSchema = Schema.Struct({ ...AnnotationTagFields, readAt })
  .annotate({
    description:
      "Annotation tags. A tag whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type AnnotationTag = Schema.Schema.Type<typeof AnnotationTagSchema>;
