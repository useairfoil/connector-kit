import { assert, describe, expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";

import { licenseRecord, salesDepartment, smbDepartment, worker } from "./fixtures";
import { byPath, makeConnector, onePage } from "./helpers";

const now = Date.parse("2026-12-05T12:00:00.000Z");

describe("snapshot tables", () => {
  it.effect("send every row with readAt, then nothing until the list changes", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource } = yield* makeConnector(() => onePage([salesDepartment, smbDepartment]));
      const changes = resource("departments")?.changes;
      assert(changes !== undefined);

      const first = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });
      const unchanged = yield* changes.fetch({ cursor: first.cursor });

      expect(first.rows).toMatchInlineSnapshot(`
        [
          {
            "created_at": 2023-12-01T08:00:21.551Z,
            "department_hierarchy_id": [
              "65699295fb7bc7c3510f4075",
            ],
            "id": "65699295fb7bc7c3510f4075",
            "name": "Sales",
            "parent_id": null,
            "readAt": 2026-12-05T12:00:00.000Z,
            "reference_code": "10f4075",
            "updated_at": 2025-04-20T13:50:50.632Z,
          },
          {
            "created_at": 2023-12-01T08:00:21.744Z,
            "department_hierarchy_id": [
              "65699295fb7bc7c3510f4075",
              "65699295fb7bc7c3510f407f",
            ],
            "id": "65699295fb7bc7c3510f407f",
            "name": "SMB",
            "parent_id": "65699295fb7bc7c3510f4075",
            "readAt": 2026-12-05T12:00:00.000Z,
            "reference_code": "10f407f",
            "updated_at": 2025-04-20T13:50:50.674Z,
          },
        ]
      `);
      expect(unchanged.rows).toEqual([]);
    }),
  );
});

describe("sorted tables", () => {
  it.effect("backfill reads pages in id order and follows next_link", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(() => ({
        items: [worker("w1", "2026-10-01T14:03:41+00:00")],
        next: Option.some("https://rest.ripplingapis.com/workers/?cursor=c2"),
      }));
      const backfill = resource("workers")?.backfill;
      assert(backfill !== undefined);

      const first = yield* backfill.fetch({ cutoff: "2026-12-01T00:00:00.000Z" });
      yield* backfill.fetch({
        cutoff: "2026-12-01T00:00:00.000Z",
        pageCursor: first.nextPageCursor,
      });

      expect(first.rows[0]).toMatchObject({
        id: "w1",
        updated_at: new Date("2026-10-01T14:03:41Z"),
        custom_fields:
          '[{"id":"65b2c3d4e5f6789012345678","name":"employee_is_manager_api","type":"text","value":"True"}]',
      });
      expect(first.hasMore).toBe(true);
      expect((yield* calls).map(({ path, params, from }) => [path, params, Option.getOrNull(from)]))
        .toMatchInlineSnapshot(`
        [
          [
            "/workers/",
            {
              "expand": "custom_fields",
              "order_by": "id",
            },
            null,
          ],
          [
            "/workers/",
            {
              "expand": "custom_fields",
              "order_by": "id",
            },
            "https://rest.ripplingapis.com/workers/?cursor=c2",
          ],
        ]
      `);
    }),
  );

  it.effect("changes read newest first and stop at the first row before the cursor", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource, calls } = yield* makeConnector(({ from }) =>
        Option.isNone(from)
          ? {
              items: [worker("w3", "2026-12-05T11:59:00+00:00")],
              next: Option.some("https://rest.ripplingapis.com/workers/?cursor=c2"),
            }
          : {
              // The second row is older than the cursor less 5 minutes, so
              // the read stops here.
              items: [
                worker("w2", "2026-12-05T11:51:00+00:00"),
                worker("w1", "2026-12-05T11:49:00+00:00"),
              ],
              next: Option.some("https://rest.ripplingapis.com/workers/?cursor=c3"),
            },
      );
      const changes = resource("workers")?.changes;
      assert(changes !== undefined);

      const result = yield* changes.fetch({ cursor: "2026-12-05T11:55:00.000Z" });

      expect(result.rows).toMatchObject([{ id: "w3" }, { id: "w2" }]);
      expect(result.cursor).toBe("2026-12-05T12:00:00.000Z");
      expect((yield* calls).map(({ params }) => params.order_by)).toEqual([
        "updated_at desc",
        "updated_at desc",
      ]);
    }),
  );
});

describe("tables read per parent", () => {
  it.effect("supergroup members join the group ID to the member ID", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector(
        byPath({
          "/supergroups/": [{ id: "g1" }],
          "/supergroups/g1/members/": [
            {
              id: "m1",
              created_at: "2026-01-01T00:00:00+00:00",
              updated_at: "2026-01-01T00:00:00+00:00",
              worker_id: "w1",
            },
          ],
        }),
      );
      const changes = resource("supergroup_members")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(rows).toMatchObject([{ id: "m1", group_id: "g1", key: "g1:m1", worker_id: "w1" }]);
    }),
  );

  it.effect("custom object records keep the company's own fields in values", () =>
    Effect.gen(function* () {
      const { resource } = yield* makeConnector(
        byPath({
          "/custom-objects/": [{ api_name: "licenses_1__c" }],
          "/custom-objects/licenses_1__c/records/": [
            { ...licenseRecord, __meta: { redacted_fields: [] } },
          ],
        }),
      );
      const changes = resource("custom_object_records")?.changes;
      assert(changes !== undefined);

      const { rows } = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      expect(rows).toMatchObject([
        {
          key: "licenses_1__c:019c4efd-a27c-78ff-aeb2-7ee4becbf614",
          custom_object: "licenses_1__c",
          name: "License 1",
          created_by: { id: "6569928dfb7bc7c3510f3f14", display_value: "Jane Smith" },
          values: new Map([["textfield__c", '"A"']]),
        },
      ]);
    }),
  );
});
