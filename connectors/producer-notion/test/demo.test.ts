import { expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { BlockSchema, CommentSchema } from "../src/schemas/content";
import { DataSourceSchema, ViewSchema } from "../src/schemas/databases";
import { PageSchema } from "../src/schemas/pages";
import { UserSchema } from "../src/schemas/workspace";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

it.effect("writes every table, with links between them", () =>
  Effect.gen(function* () {
    const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
    // Each row counts as a byte, so this writes the setup and a few groups.
    const layer = Layer.succeed(Ingestor.Ingestor)({
      ingest: (options) =>
        Ref.update(written, (all) => [...all, options]).pipe(
          Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
        ),
    });
    yield* Demo.run(demo, { bytes: 200, seed: 42, now, groupsPerChunk: 2 }).pipe(
      Effect.provide(layer),
    );
    const batches = yield* Ref.get(written);
    const rows = <S extends Schema.Top>(name: string, schema: S) =>
      Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
        batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
      );

    for (const [name, schema] of Object.entries(tableSchemas)) {
      expect(rows(name, schema).length, name).toBeGreaterThan(0);
    }
    const users = new Set(rows("users", UserSchema).map(({ id }) => id));
    const sources = new Set(rows("data_sources", DataSourceSchema).map(({ id }) => id));
    const pages = rows("pages", PageSchema);
    const pageIds = new Set(pages.map(({ id }) => id));
    for (const page of pages) {
      expect(users.has(String(page.created_by_id))).toBe(true);
      if (page.parent.data_source_id != null)
        expect(sources.has(page.parent.data_source_id)).toBe(true);
    }
    for (const block of rows("blocks", BlockSchema)) expect(pageIds.has(block.page_id)).toBe(true);
    for (const comment of rows("comments", CommentSchema)) {
      expect(pageIds.has(comment.page_id)).toBe(true);
    }
    for (const view of rows("views", ViewSchema)) {
      expect(sources.has(String(view.data_source_id))).toBe(true);
    }
  }),
);
