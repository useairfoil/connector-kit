import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, readAt } from "./shared";

export const ColorFields = {
  background: field(Schema.String, "Background color, such as #ac725e."),
  foreground: field(Schema.String, "Text color, such as #1d1d1d."),
};

export const ColorSchema = Schema.Struct({
  id: field(Schema.String, "Kind and color ID, joined by `:`, such as event:5."),
  kind: field(Schema.String, "`calendar` or `event`."),
  colorId: field(Schema.String, "The `colorId` used on calendars or events."),
  ...ColorFields,
  readAt,
})
  .annotate({ description: "Google's color palette for the `colorId` of calendars and events." })
  .pipe(Iceberg.identifier("id"));

export type Color = Schema.Schema.Type<typeof ColorSchema>;
