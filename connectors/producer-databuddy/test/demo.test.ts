import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { CustomEventSchema } from "../src/schemas/custom-events";
import { EngagementSchema } from "../src/schemas/engagement";
import { ErrorSchema } from "../src/schemas/errors";
import { EventSchema } from "../src/schemas/events";
import { OutgoingLinkSchema } from "../src/schemas/outgoing-links";
import { WebVitalSchema } from "../src/schemas/web-vitals";
import { WebsiteSchema } from "../src/schemas/websites";

const now = new Date("2026-10-01T00:00:00.000Z");

// Each row counts as a byte, so this writes one chunk of 50 visits.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);

  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });

  yield* Demo.run(demo, { bytes: 2, seed: 42, now, groupsPerChunk: 50 }).pipe(
    Effect.provide(layer),
  );

  return yield* Ref.get(written);
});

const rowsOf = <S extends Schema.Top>(
  written: ReadonlyArray<Ingestor.IngestOptions>,
  resource: string,
  schema: S,
) =>
  Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
    written.filter((item) => item.resource === resource).flatMap((item) => item.batch.rows),
  );

describe("Databuddy demo", () => {
  it.effect("writes visits whose rows link to their page views and website", () =>
    Effect.gen(function* () {
      const written = yield* generate;

      for (const table of [...demo.setup.tables, ...demo.group.tables]) {
        const ids = written
          .filter((item) => item.resource === table.name)
          .flatMap((item) => item.batch.rows)
          .map((row) => Schema.decodeUnknownSync(Schema.Struct({ id: Schema.String }))(row).id);

        expect(ids.length, table.name).toBeGreaterThan(0);
        expect(new Set(ids).size, table.name).toBe(ids.length);
      }

      const websites = new Set(rowsOf(written, "websites", WebsiteSchema).map((row) => row.id));
      const events = rowsOf(written, "events", EventSchema);
      const sessions = new Set(events.map((row) => row.session_id));
      const linked = [
        ...rowsOf(written, "custom_events", CustomEventSchema),
        ...rowsOf(written, "engagement", EngagementSchema),
        ...rowsOf(written, "errors", ErrorSchema),
        ...rowsOf(written, "web_vitals", WebVitalSchema),
        ...rowsOf(written, "outgoing_links", OutgoingLinkSchema),
      ];
      expect(
        linked.filter((row) => row.session_id === null || !sessions.has(row.session_id)),
      ).toEqual([]);
      expect([...events, ...linked].filter((row) => !websites.has(row.website_id))).toEqual([]);
      expect([...events, ...linked].filter((row) => row.version > now)).toEqual([]);

      expect(events[0]).toMatchInlineSnapshot(`
        {
          "anonymous_id": "anon_fb9220d9-b0fd-4322-8486-492457c38909",
          "browser_name": "Chrome",
          "city": "London",
          "country": "United Kingdom",
          "device_type": "desktop",
          "event_name": "screen_view",
          "groups": Map {},
          "id": "11400714819323198485",
          "os_name": "macOS",
          "path": "https://acme.example.com/blog/cookieless-analytics",
          "profile_id": null,
          "property_keys": [],
          "referrer": "",
          "region": "England",
          "scroll_depth": 28,
          "session_id": "sess_1ffc41a7-170e-44a4-b882-fcfe9e130564",
          "time_on_page": 139,
          "utm_campaign": null,
          "utm_content": null,
          "utm_medium": null,
          "utm_source": null,
          "utm_term": null,
          "version": 2026-09-30T23:43:00.000Z,
          "website_id": "6f1c2a9e-3b7d-4e58-9a0c-2d4f8b1e7c35",
        }
      `);
    }),
  );
});
