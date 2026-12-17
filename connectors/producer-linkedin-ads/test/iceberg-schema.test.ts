import { expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { tableSchemas } from "../src/tables";

type Field = Effect.Success<
  ReturnType<typeof Iceberg.makeCreateTableRequest>
>["schema"]["fields"][number];

const undocumented = (fields: ReadonlyArray<Field>, path: string): ReadonlyArray<string> =>
  fields.flatMap((field) => [
    ...(field.doc ? [] : [`${path}.${field.name}`]),
    ...(typeof field.type !== "string" && field.type.type === "struct"
      ? undocumented(field.type.fields, `${path}.${field.name}`)
      : []),
  ]);

it.effect("compiles every table, keyed by id, with every field documented", () =>
  Effect.gen(function* () {
    const missing: Array<string> = [];
    for (const [name, schema] of Object.entries(tableSchemas)) {
      const { schema: table } = yield* Iceberg.makeCreateTableRequest(schema, { name });
      const keys = table.fields.filter((field) =>
        table["identifier-field-ids"]?.includes(field.id),
      );
      expect(keys.map((field) => field.name)).toEqual(["id"]);
      missing.push(...undocumented(table.fields, name));
    }
    expect(missing).toEqual([]);
  }),
);
