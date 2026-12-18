import { assert, describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";

import { customer } from "./fixtures";
import { makeConnector } from "./helpers";

describe("customers", () => {
  it.effect("backfills the whole list, then reads changes from 5 minutes before the cursor", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(() => [
        customer,
        { ...customer, id: "old", resource_version: undefined, deleted: true },
      ]);
      const customers = resource("customers");
      assert(customers?.backfill !== undefined && customers.changes !== undefined);

      const page = yield* customers.backfill.fetch({ cutoff: "2026-12-09T10:00:00.000Z" });
      yield* customers.changes.fetch({ cursor: "2026-12-09T10:00:00.000Z" });

      expect(page.rows).toMatchObject([
        { id: "__test__KyVnHhSBWlC1T2cj", _af_deleted: false },
        { id: "old", resource_version: new Date("2016-09-28T00:00:00.000Z"), _af_deleted: true },
      ]);
      expect(
        (yield* calls).map(
          ({ method, path, request }) => `${method} ${path} ${JSON.stringify(request.params)}`,
        ),
      ).toMatchInlineSnapshot(`
          [
            "page /customers {"include_deleted":true}",
            "list /customers {"include_deleted":true,"updated_at[after]":1796810100}",
          ]
        `);
    }),
  );
});
