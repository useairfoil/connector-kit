import { assert, describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { pageSize } from "../src/client/client";
import { member, product } from "./fixtures";
import { makeConnector } from "./helpers";

const lists = [{ id: "list_a" }, { id: "list_b" }];

describe("list_members", () => {
  it.effect("pages each audience in turn, then reads changes from a bit before the cursor", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(({ path, request }) => {
        if (path === "/lists") return lists;
        if (path === "/lists/list_a/members" && request.offset === 0) {
          return Array.from({ length: pageSize }, () => member);
        }
        return [member];
      });
      const backfill = resource("list_members")?.backfill;
      const changes = resource("list_members")?.changes;
      assert(backfill !== undefined && changes !== undefined);
      const cursors: Array<unknown> = [];
      let pageCursor: string | undefined;
      for (;;) {
        const page = yield* backfill.fetch({
          cutoff: "2026-12-08T11:00:00.000Z",
          ...(pageCursor === undefined ? {} : { pageCursor }),
        });
        if (!page.hasMore) break;
        pageCursor = String(page.nextPageCursor);
        cursors.push(pageCursor);
      }
      yield* changes.fetch({ cursor: "2026-12-08T11:00:00.000Z" });

      expect(cursors).toEqual(["0:1000", "1:0", "2:0"]);
      expect(
        (yield* calls)
          .filter(({ path }) => path !== "/lists")
          .map(
            ({ path, request }) =>
              `${path} ${request.offset ?? ""} ${JSON.stringify(request.params)}`,
          ),
      ).toMatchInlineSnapshot(`
        [
          "/lists/list_a/members 0 {"sort_field":"timestamp_opt","sort_dir":"ASC"}",
          "/lists/list_a/members 1000 {"sort_field":"timestamp_opt","sort_dir":"ASC"}",
          "/lists/list_b/members 0 {"sort_field":"timestamp_opt","sort_dir":"ASC"}",
          "/lists/list_a/members  {"since_last_changed":"2026-12-08T10:55:00.000Z"}",
          "/lists/list_b/members  {"since_last_changed":"2026-12-08T10:55:00.000Z"}",
        ]
      `);
    }),
  );
});

describe("product_variants", () => {
  it.effect("reads the variants endpoint when a product lists 50", () =>
    Effect.gen(function* () {
      const full = {
        ...product,
        id: "full",
        variants: Array.from({ length: 50 }, () => product.variants[0]),
      };
      const { resource, calls } = yield* makeConnector(({ path }) => {
        if (path === "/ecommerce/stores") return [{ id: "demo-store" }];
        if (path.endsWith("/products")) return [product, full];
        if (path.endsWith("/variants"))
          return Array.from({ length: 60 }, () => product.variants[0]);
        return [];
      });
      const changes = resource("product_variants")?.changes;
      assert(changes !== undefined);
      const { rows } = yield* changes.fetch({
        cursor: "2026-12-08T11:00:00.000Z",
      });

      expect(rows.length).toBe(product.variants.length + 60);
      expect((yield* calls).map(({ path }) => path)).toContain(
        "/ecommerce/stores/demo-store/products/full/variants",
      );
    }),
  );
});
