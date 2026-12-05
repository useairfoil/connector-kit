import { assert, describe, expect, it } from "@effect/vitest";
import { Effect, Ref } from "effect";
import { TestClock } from "effect/testing";

import { demo } from "../src/demo";
import { manifest } from "../src/index";
import { tableSchemas } from "../src/tables";
import { makeConnector, team } from "./helpers";

const cursor = "2026-12-04T10:00:00.000Z";
const both = new Set(["calendars", "events"]);

describe("feed", () => {
  it.effect("matches the manifest, the tables and the demo", () =>
    Effect.gen(function* () {
      const { connector } = yield* makeConnector(team);
      const names = connector.resources.map((resource) => resource.name);

      expect(names).toEqual(manifest.resources.map((resource) => resource.name));
      expect(Object.keys(tableSchemas)).toEqual(names);
      expect(connector.changes?.resources.map((resource) => resource.name)).toEqual(names);
      for (const table of demo.group.tables) {
        const resource = connector.resources.find((item) => item.name === table.name);
        expect(table.rowSchema).toBe(resource?.rowSchema);
        expect(table.version).toBe(resource?.version);
      }
    }),
  );

  it.effect("sends a calendar again only when its rows change", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(Date.parse(cursor));
      const { connector, feed } = yield* makeConnector(team);
      const changes = connector.changes;
      assert(changes !== undefined);
      const run = (selected: ReadonlySet<string>) =>
        changes.fetch({ cursor, selected }).pipe(
          Effect.map(({ rows }) => ({
            calendars: rows.calendars?.length,
            events: rows.events?.length,
            readAt: [
              ...new Set(
                [...(rows.calendars ?? []), ...(rows.events ?? [])].map((row) =>
                  row.readAt.toISOString(),
                ),
              ),
            ],
          })),
        );

      yield* Effect.forEach(connector.resources, (resource) => resource.check);
      const first = yield* run(both);
      // DTSTAMP changes on every download, and is not a change.
      yield* Ref.update(feed, (body) =>
        body.replaceAll("DTSTAMP:20261204T103219Z", "DTSTAMP:20261204T110000Z"),
      );
      yield* TestClock.adjust("30 minutes");
      const unchanged = yield* run(both);
      yield* Ref.update(feed, (body) => body.replace("SUMMARY:Out of office", "SUMMARY:Vacation"));
      const changed = yield* run(both);

      expect({ first, unchanged, changed }).toMatchInlineSnapshot(`
        {
          "changed": {
            "calendars": 1,
            "events": 4,
            "readAt": [
              "2026-12-04T10:30:00.000Z",
            ],
          },
          "first": {
            "calendars": 1,
            "events": 4,
            "readAt": [
              "2026-12-04T10:00:00.000Z",
            ],
          },
          "unchanged": {
            "calendars": 0,
            "events": 0,
            "readAt": [],
          },
        }
      `);
    }),
  );
});
