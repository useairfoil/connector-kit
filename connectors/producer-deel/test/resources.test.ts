import { assert, describe, expect, it } from "@effect/vitest";
import { Effect, Option } from "effect";
import { TestClock } from "effect/testing";

import { contract, invoice, milestone, payrollCycle, timeOff } from "./fixtures";
import { byPath, makeConnector, notFound } from "./helpers";

const now = Date.parse("2026-12-05T12:00:00.000Z");

describe("time_offs", () => {
  it.effect("backfills up to the cutoff, with deleted requests", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(() => ({
        items: [timeOff],
        next: Option.some("n2"),
      }));
      const backfill = resource("time_offs")?.backfill;
      assert(backfill !== undefined);

      const page = yield* backfill.fetch({ cutoff: "2026-12-01T00:00:00.000Z" });

      expect(page.rows[0]).toMatchObject({ id: "to-1", updated_at: new Date(timeOff.updated_at) });
      expect({ hasMore: page.hasMore, request: (yield* calls)[0]?.request }).toMatchInlineSnapshot(`
          {
            "hasMore": true,
            "request": {
              "from": {
                "_id": "Option",
                "_tag": "None",
              },
              "paging": {
                "kind": "cursor",
                "param": "next",
                "size": 200,
                "sizeParam": "page_size",
              },
              "params": {
                "include_deleted_time_offs": true,
                "updated_end_date": "2026-12-01T00:00:00.000Z",
              },
            },
          }
        `);
    }),
  );

  it.effect("reads changes from 5 minutes before the cursor", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource, calls } = yield* makeConnector(() => [timeOff]);
      const changes = resource("time_offs")?.changes;
      assert(changes !== undefined);

      const result = yield* changes.fetch({ cursor: "2026-12-05T11:55:00.000Z" });

      expect(result.cursor).toBe("2026-12-05T12:00:00.000Z");
      expect((yield* calls)[0]?.request.params).toMatchInlineSnapshot(`
        {
          "include_deleted_time_offs": true,
          "updated_start_date": "2026-12-05T11:50:00.000Z",
        }
      `);
    }),
  );
});

describe("invoices", () => {
  it.effect("read every status in the last lookbackDays each hour", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource, calls } = yield* makeConnector(() => [invoice]);
      const changes = resource("invoices")?.changes;
      assert(changes !== undefined);

      const first = yield* changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });
      const unchanged = yield* changes.fetch({ cursor: first.cursor });

      expect(first.rows).toMatchObject([{ id: "inv-1", readTime: new Date(now) }]);
      expect(unchanged.rows).toEqual([]);
      expect((yield* calls)[0]?.request.params).toMatchInlineSnapshot(`
        {
          "include": "cor",
          "issued_from_date": "2026-09-06",
          "issued_to_date": "2026-12-06",
          "status": "all",
        }
      `);
    }),
  );
});

describe("snapshot tables", () => {
  it.effect("send every row with one readAt, then nothing until the list changes", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      let contracts = [contract("c-1", "eor")];
      const { resource } = yield* makeConnector(() => contracts);
      const changes = resource("contracts")?.changes;
      assert(changes !== undefined);
      const read = changes.fetch({ cursor: "2026-12-05T11:00:00.000Z" });

      const first = yield* read;
      const unchanged = yield* read;
      contracts = [...contracts, contract("c-2", "milestones")];
      const changed = yield* read;

      expect(first.rows).toMatchObject([{ id: "c-1", readAt: new Date(now) }]);
      expect(unchanged.rows).toEqual([]);
      expect(changed.rows).toHaveLength(2);
    }),
  );
});

describe("tables read per contract", () => {
  const respond = byPath({
    "/contracts": [
      contract("c-1", "milestones"),
      contract("c-2", "eor"),
      contract("c-3", "payg_milestones"),
    ],
    "/contracts/c-1/milestones": [milestone],
    "/contracts/c-3/milestones": notFound,
  });

  it.effect("read only contracts of the right type, and skip removed ones", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource, calls } = yield* makeConnector(respond);
      const changes = resource("contract_milestones")?.changes;
      assert(changes !== undefined);

      const result = yield* changes.fetch({ cursor: "2026-12-04T12:00:00.000Z" });

      expect(result.rows).toMatchObject([{ contract_id: "c-1", id: "7" }]);
      expect((yield* calls).map((call) => call.path)).toEqual([
        "/contracts",
        "/contracts/c-1/milestones",
        "/contracts/c-3/milestones",
      ]);
    }),
  );

  it.effect("check only the first contract", () =>
    Effect.gen(function* () {
      const { resource, calls } = yield* makeConnector(respond);

      yield* resource("contract_milestones")?.check ?? Effect.void;

      expect((yield* calls).map((call) => call.path)).toEqual([
        "/contracts",
        "/contracts/c-1/milestones",
      ]);
    }),
  );
});

describe("payroll_gross_to_net", () => {
  it.effect("reads cycles that have a report, keyed by cycle and contract", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(now);
      const { resource, calls } = yield* makeConnector(
        byPath({
          "/legal-entities": [{ id: "le-1", name: "Northwind Labs Ltd" }],
          "/legal-entities/le-1/payroll-events": [
            payrollCycle("pc-1", true),
            payrollCycle("pc-2", false),
          ],
          "/reports/payroll/cycles/pc-1/gross-to-net": [
            { contract_oid: "c-1", currency: "GBP", items: [{ label: "Net pay", value: 4210 }] },
          ],
        }),
      );
      const changes = resource("payroll_gross_to_net")?.changes;
      assert(changes !== undefined);

      const result = yield* changes.fetch({ cursor: "2026-12-04T12:00:00.000Z" });

      expect(result.rows).toMatchObject([{ key: "pc-1:c-1", cycle_id: "pc-1" }]);
      expect((yield* calls).map((call) => call.path)).not.toContain(
        "/reports/payroll/cycles/pc-2/gross-to-net",
      );
    }),
  );
});
