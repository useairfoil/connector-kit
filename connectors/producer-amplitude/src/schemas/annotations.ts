import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, IsoDate, Long, readAt } from "./shared";

export const AnnotationCategoryFields = {
  id: field(Long, "Category ID."),
  category: field(Schema.String, "Category name."),
};

export const AnnotationFields = {
  id: field(Long, "Annotation ID."),
  start: field(IsoDate, "Time it marks."),
  end: field(Schema.NullOr(IsoDate), "End of the time range it marks. Null for one point."),
  label: field(Schema.String, "Title shown on charts."),
  details: field(Schema.NullOr(Schema.String), "Longer text."),
  category: field(
    Schema.Struct(AnnotationCategoryFields),
    "Its category. Without one, Amplitude puts it in `Uncategorized`.",
  ),
  chart_id: field(Schema.NullOr(Schema.String), "Chart it shows on. Null shows it on all charts."),
};

export const AnnotationSchema = Schema.Struct({ ...AnnotationFields, readAt })
  .annotate({
    description:
      "Chart annotations. An annotation whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type Annotation = Schema.Schema.Type<typeof AnnotationSchema>;

export const AnnotationCategorySchema = Schema.Struct({ ...AnnotationCategoryFields, readAt })
  .annotate({
    description:
      "Annotation categories. A category whose `readAt` is older than the newest `readAt` was deleted.",
  })
  .pipe(Iceberg.identifier("id"));

export type AnnotationCategory = Schema.Schema.Type<typeof AnnotationCategorySchema>;
