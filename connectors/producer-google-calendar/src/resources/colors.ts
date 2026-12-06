import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Schema } from "effect";

import type { ResourceContext } from "./shared";

import { ColorFields, ColorSchema } from "../schemas/colors";

const PaletteSchema = Schema.Record(Schema.String, Schema.Struct(ColorFields));
const ColorsApiSchema = Schema.Struct({ calendar: PaletteSchema, event: PaletteSchema });

/** Google's palette is the same for everyone and rarely changes. */
export const makeColors = ({ client }: ResourceContext) => {
  const read = client.get(ColorsApiSchema, "/colors");
  return Resource.entity({
    name: "colors",
    rowSchema: ColorSchema,
    version: "readAt",
    check: Effect.asVoid(read),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: Duration.days(1),
      fetch: () =>
        Effect.gen(function* () {
          const colors = yield* read;
          const readAt = yield* DateTime.nowAsDate;
          return {
            rows: (["calendar", "event"] as const).flatMap((kind) =>
              Object.entries(colors[kind]).map(([colorId, color]) => ({
                ...color,
                id: `${kind}:${colorId}`,
                kind,
                colorId,
                readAt,
              })),
            ),
            cursor: yield* Cursor.nowIsoDateTime,
          };
        }),
    }),
  });
};
