import { describe, expect, it } from "@effect/vitest";
import { Faker, base, en } from "@faker-js/faker";
import { Deferred, Effect, Fiber, Layer, Logger, Option, Ref, References, Schema } from "effect";

import { parseSize } from "../src/connector-app/demo";
import * as Demo from "../src/demo";
import { compileRow } from "../src/demo/generate";
import * as Iceberg from "../src/iceberg";
import { compileTable } from "../src/iceberg/table";
import { makeRowEncoder } from "../src/ingestor/arrow";
import { Ingestor, type IngestOptions } from "../src/ingestor/service";

const now = new Date("2026-10-01T00:00:00.000Z");

const contextOf = (seed: number): Demo.DemoContext => {
  const faker = new Faker({ locale: [en, base] });
  faker.seed(seed);

  return { faker, now };
};

const Row = Schema.Struct({
  id: Schema.String,
  version: Schema.Date,
  state: Schema.Literals(["open", "closed"]),
  count: Schema.Int,
  score: Schema.Finite,
  total: Schema.BigInt,
  note: Schema.NullOr(Schema.String),
  extra: Schema.optional(Schema.Boolean),
  details: Schema.Struct({
    tags: Schema.Array(Schema.String),
    labels: Schema.ReadonlyMap(Schema.String, Schema.Int),
  }),
  _af_deleted: Schema.optional(Schema.Boolean),
}).pipe(Iceberg.identifier("id"));

describe("demo rows", () => {
  it.effect("fill rows the row schema and the Arrow encoder accept", () =>
    Effect.gen(function* () {
      const fill = yield* compileRow(Row);
      const { schema } = yield* compileTable(Row);
      const encode = yield* makeRowEncoder(schema, "version");
      const context = contextOf(1);
      const rows = Array.from({ length: 200 }, (_, index) => fill(context, { id: `row_${index}` }));

      const decoded = yield* Effect.forEach(rows, (row) =>
        Schema.decodeUnknownEffect(Schema.toType(Row))(row),
      );

      const batch = yield* encode(decoded);
      expect(batch.numRows).toBe(200);
      expect(rows.some((row) => "_af_deleted" in row)).toBe(false);
    }),
  );

  it.effect("keep the row's own values and leave optional fields out", () =>
    Effect.gen(function* () {
      const fill = yield* compileRow(Row);
      const row = fill(contextOf(1), { id: "row_1", note: null, state: "closed" });
      expect([row.id, row.note, row.state]).toEqual(["row_1", null, "closed"]);
      expect(["extra", "_af_deleted"].filter((name) => name in row)).toEqual([]);
    }),
  );

  it.effect("repeat with the same seed and time", () =>
    Effect.gen(function* () {
      const fill = yield* compileRow(Row);
      expect(fill(contextOf(7), {})).toEqual(fill(contextOf(7), {}));

      expect(fill(contextOf(7), {})).toMatchInlineSnapshot(`
        {
          "count": 679,
          "details": {
            "labels": Map {
              "over hmph" => 472,
              "brr secrecy warped" => 40,
            },
            "tags": [
              "inspection",
              "genuine",
              "mmm bah",
            ],
          },
          "id": "bleak",
          "note": "eek",
          "score": 803.74,
          "state": "open",
          "total": 38094n,
          "version": 2025-04-14T23:03:03.353Z,
        }
      `);
    }),
  );

  it.effect("fail on a schema they can't fill, with its path", () =>
    Effect.gen(function* () {
      const error = yield* compileRow(
        Schema.Struct({ value: Schema.Union([Schema.String, Schema.Int]) }),
      ).pipe(Effect.flip);

      expect(error.message).toMatchInlineSnapshot(
        `"$.value: a union of several types is not supported in demo data"`,
      );
    }),
  );
});

describe("demo sizes", () => {
  it("parses decimal and binary byte sizes", () => {
    expect([parseSize("512kB"), parseSize("128MB"), parseSize("1.5 GB")]).toEqual([
      Option.some(512_000),
      Option.some(128_000_000),
      Option.some(1_500_000_000),
    ]);
    expect([parseSize("512KiB"), parseSize("128MiB"), parseSize("1GiB")]).toEqual([
      Option.some(512 * 1024),
      Option.some(128 * 1024 ** 2),
      Option.some(1024 ** 3),
    ]);

    for (const input of ["0MB", "-1MB", "garbage", "5 apples", "Infinity", "0.5 B"]) {
      expect(parseSize(input)).toEqual(Option.none());
    }
    expect(parseSize(`${Number.MAX_SAFE_INTEGER}GiB`)).toEqual(Option.none());
  });
});

const Plan = Schema.Struct({
  id: Schema.String,
  version: Schema.Date,
}).pipe(Iceberg.identifier("id"));

const Account = Schema.Struct({
  id: Schema.String,
  version: Schema.Date,
  plan: Schema.NonEmptyString,
}).pipe(Iceberg.identifier("id"));

const plans = Demo.table({ name: "plans", rowSchema: Plan, version: "version" });
const accounts = Demo.table({ name: "accounts", rowSchema: Account, version: "version" });
const events = Demo.table({ name: "events", rowSchema: Plan, version: "version" });

const demo = Demo.define({
  name: "test",
  setup: {
    tables: [plans],
    rows: () => ({ plans: [{ id: "plan_0" }] }),
  },
  group: {
    tables: [accounts, events],
    rows: (index) => ({
      accounts: [{ id: `acct_${index}`, plan: "plan_0" }],
      // Only later groups have events, so early chunks can be empty.
      events: index >= 4 ? [{ id: `evt_${index}` }] : [],
    }),
  },
});

// Every row counts as 100 bytes.
const recordingIngestor = (resourceNames?: ReadonlyArray<string>) =>
  Effect.gen(function* () {
    const written = yield* Ref.make<ReadonlyArray<IngestOptions>>([]);

    const layer = Layer.succeed(Ingestor)({
      resourceNames,
      ingest: (options) =>
        Ref.update(written, (all) => [...all, options]).pipe(
          Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length * 100 }),
        ),
    });

    return { written, layer };
  });

const runWith = (
  options: {
    readonly bytes: number;
    readonly resourceNames?: ReadonlyArray<string>;
    readonly batchSize?: number;
  },
  selected: Demo.DemoDefinition = demo,
) =>
  Effect.gen(function* () {
    const { written, layer } = yield* recordingIngestor(options.resourceNames);

    const totals = yield* Demo.run(selected, {
      bytes: options.bytes,
      seed: 1,
      now,
      batchSize: options.batchSize,
      groupsPerChunk: 2,
    }).pipe(Effect.provide(layer));

    const batches = (yield* Ref.get(written)).map(
      ({ resource, source, batch }) => `${source} ${resource} ${batch.rows.length}`,
    );

    return { totals, batches };
  });

describe("demo run", () => {
  it.effect("repeats explicit seeds, including zero, but not unseeded runs", () =>
    Effect.gen(function* () {
      const rows = (seed?: number) =>
        Effect.gen(function* () {
          const { written, layer } = yield* recordingIngestor();
          yield* Demo.run(demo, { bytes: 700, now, seed, groupsPerChunk: 2 }).pipe(
            Effect.provide(layer),
          );
          return yield* Ref.get(written);
        });

      const zero = yield* rows(0);
      expect(yield* rows(0)).toEqual(zero);
      const one = yield* rows(1);
      expect(yield* rows(1)).toEqual(one);
      expect(zero).not.toEqual(one);
      expect(yield* rows()).not.toEqual(yield* rows());
    }),
  );

  it.effect("logs progress with human-readable sizes instead of bytes", () =>
    Effect.gen(function* () {
      const progress: Array<Readonly<Record<string, unknown>>> = [];
      const logger = Logger.make((options) => {
        const messages = Array.isArray(options.message) ? options.message : [options.message];
        if (messages.includes("demo progress")) {
          progress.push(options.fiber.getRef(References.CurrentLogAnnotations));
        }
      });

      yield* runWith({ bytes: 1700 }).pipe(Effect.provide(Logger.layer([logger])));

      expect(progress.map(({ size }) => size)).toEqual([
        "100 B",
        "300 B",
        "500 B",
        "900 B",
        "1.27 KiB",
        "1.66 KiB",
      ]);
      expect(progress.every((annotations) => !("bytes" in annotations))).toBe(true);
    }),
  );

  it.effect("writes setup rows first, then chunks until the size", () =>
    Effect.gen(function* () {
      // Setup is 100 bytes, then chunks of 2 groups add 200, 200 and 400.
      const { totals, batches } = yield* runWith({ bytes: 700 });
      expect(totals.bytes).toBe(900);

      expect(batches).toMatchInlineSnapshot(`
        [
          "demo plans 1",
          "demo accounts 2",
          "demo accounts 2",
          "demo accounts 2",
          "demo events 2",
        ]
      `);
    }),
  );

  it.effect("stops after setup rows when they reach the size", () =>
    Effect.gen(function* () {
      const { totals, batches } = yield* runWith({ bytes: 100 });
      expect(totals.bytes).toBe(100);
      expect(batches).toEqual(["demo plans 1"]);
    }),
  );

  it.effect("writes setup tables once when no group table is bound", () =>
    Effect.gen(function* () {
      const { totals, batches } = yield* runWith({ bytes: 1024 ** 2, resourceNames: ["plans"] });
      expect(totals.bytes).toBe(100);
      expect(batches).toEqual(["demo plans 1"]);
    }),
  );

  it.effect("keeps going past chunks with no rows for the bound tables", () =>
    Effect.gen(function* () {
      const { totals, batches } = yield* runWith({ bytes: 300, resourceNames: ["events"] });
      expect(totals.bytes).toBe(400);

      expect(batches).toMatchInlineSnapshot(`
        [
          "demo events 2",
          "demo events 2",
        ]
      `);
    }),
  );

  it.effect("stops after the last group when the demo has a count", () =>
    Effect.gen(function* () {
      const limited = Demo.define({ ...demo, group: { ...demo.group, count: 3 } });
      const { totals, batches } = yield* runWith({ bytes: 1024 ** 2 }, limited);
      expect(totals.bytes).toBe(400);
      expect(batches).toEqual(["demo plans 1", "demo accounts 2", "demo accounts 1"]);
    }),
  );

  it.effect("splits setup and group rows at the batch size, defaulting to 500", () =>
    Effect.gen(function* () {
      const big = Demo.define({
        ...demo,
        setup: {
          tables: [plans],
          rows: () => ({ plans: Array.from({ length: 1200 }, (_, n) => ({ id: `plan_${n}` })) }),
        },
      });

      const { batches } = yield* runWith({ bytes: 1, resourceNames: ["plans"] }, big);
      expect(batches).toEqual(["demo plans 500", "demo plans 500", "demo plans 200"]);

      const larger = yield* runWith({ bytes: 1, batchSize: 700 }, big);
      expect(larger.batches).toEqual(["demo plans 700", "demo plans 500"]);
      expect(larger.totals.rows).toBe(1200);

      const smaller = yield* runWith({ bytes: 300, batchSize: 1 });
      expect(smaller.batches).toEqual(["demo plans 1", "demo accounts 1", "demo accounts 1"]);
      expect(smaller.totals.rows).toBe(3);
    }),
  );

  it.effect("rejects non-positive and fractional batch sizes", () =>
    Effect.gen(function* () {
      for (const batchSize of [0, -1, 1.5]) {
        const error = yield* runWith({ bytes: 1, batchSize }).pipe(Effect.flip);
        expect(error.message).toBe("Invalid demo batch size");
      }
    }),
  );

  it.effect("fails when a demo row breaks the row schema", () =>
    Effect.gen(function* () {
      const broken = Demo.define({
        ...demo,
        group: {
          tables: [accounts],
          rows: () => ({ accounts: [{ id: "acct", plan: "" }] }),
        },
      });

      const error = yield* runWith({ bytes: 1000 }, broken).pipe(Effect.flip);
      expect(error.message).toBe("Invalid demo row for accounts");
    }),
  );
});

it.effect("pipelines bounded batches and waits for every acknowledgement", () =>
  Effect.gen(function* () {
    const started = yield* Ref.make(0);
    const active = yield* Ref.make(0);
    const maximum = yield* Ref.make(0);
    const windowFull = yield* Deferred.make<void>();
    const acknowledge = yield* Deferred.make<void>();
    const big = Demo.define({
      ...demo,
      setup: {
        tables: [plans],
        rows: () => ({ plans: Array.from({ length: 4_500 }, (_, n) => ({ id: `plan_${n}` })) }),
      },
    });
    const layer = Layer.succeed(Ingestor)({
      resourceNames: ["plans"],
      ingest: ({ batch }) =>
        Effect.gen(function* () {
          const count = yield* Ref.updateAndGet(started, (n) => n + 1);
          const inFlight = yield* Ref.updateAndGet(active, (n) => n + 1);
          yield* Ref.update(maximum, (n) => Math.max(n, inFlight));
          if (count === 8) yield* Deferred.succeed(windowFull, undefined);
          yield* Deferred.await(acknowledge);
          yield* Ref.update(active, (n) => n - 1);
          return { rows: batch.rows.length, bytes: batch.rows.length * 100 };
        }),
    });
    const fiber = yield* Demo.run(big, { bytes: 1, seed: 1, now }).pipe(
      Effect.provide(layer),
      Effect.forkChild,
    );
    yield* Deferred.await(windowFull);
    expect(yield* Ref.get(started)).toBe(8);
    expect(yield* Ref.get(active)).toBe(8);
    yield* Deferred.succeed(acknowledge, undefined);
    const totals = yield* Fiber.join(fiber);
    expect(totals.rows).toBe(4_500);
    expect(yield* Ref.get(started)).toBe(9);
    expect(yield* Ref.get(maximum)).toBe(8);
    expect(yield* Ref.get(active)).toBe(0);
  }),
);
