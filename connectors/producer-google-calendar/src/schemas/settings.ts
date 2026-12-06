import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, readAt } from "./shared";

export const SettingFields = {
  id: field(Schema.String, "Setting name, such as `timezone`, `locale` or `weekStart`."),
  value: field(Schema.String, "Value, as text. `weekStart` is 0 for Sunday, 1 for Monday."),
};

export const SettingSchema = Schema.Struct({ ...SettingFields, readAt })
  .annotate({
    description: "The user's Calendar settings. Google may leave out a setting at its default.",
  })
  .pipe(Iceberg.identifier("id"));

export type Setting = Schema.Schema.Type<typeof SettingSchema>;
