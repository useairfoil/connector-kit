import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { ListSchema, MemberSchema } from "../src/schemas/audiences";
import { CampaignSchema } from "../src/schemas/campaigns";
import { OrderLineSchema, OrderSchema, ProductSchema } from "../src/schemas/ecommerce";
import { EmailActivitySchema, RecipientSchema } from "../src/schemas/reports";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte, so this writes the setup and a few hundred campaigns.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });
  yield* Demo.run(demo, { bytes: 2000, seed: 42, now, groupsPerChunk: 40 }).pipe(
    Effect.provide(layer),
  );
  const batches = yield* Ref.get(written);
  const count = (name: string) =>
    batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows).length;
  const rows = <S extends Schema.Top>(name: string, schema: S) =>
    Schema.decodeUnknownSync(Schema.Array(Schema.toType(schema)))(
      batches.filter(({ resource }) => resource === name).flatMap(({ batch }) => batch.rows),
    );
  return { count, rows };
});

describe("Mailchimp demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { count, rows } = yield* generate;
      const lists = new Set(rows("lists", ListSchema).map((row) => row.id));
      const members = rows("list_members", MemberSchema);
      const memberKeys = new Set(members.map((row) => row.key));
      const campaigns = new Set(rows("campaigns", CampaignSchema).map((row) => row.id));
      const products = new Set(rows("products", ProductSchema).map((row) => row.id));
      const orders = new Set(rows("orders", OrderSchema).map((row) => row.id));

      expect(Object.keys(tableSchemas).filter((name) => count(name) === 0)).toEqual([]);
      expect(memberKeys.size).toBe(members.length);
      expect(members.every((row) => lists.has(row.list_id ?? ""))).toBe(true);
      for (const [name, schema] of [
        ["campaign_recipients", RecipientSchema],
        ["campaign_email_activity", EmailActivitySchema],
      ] as const) {
        for (const row of rows(name, schema)) {
          expect(campaigns.has(row.campaign_id ?? "")).toBe(true);
          expect(memberKeys.has(`${row.list_id}:${row.email_id}`)).toBe(true);
        }
      }
      for (const line of rows("order_lines", OrderLineSchema)) {
        expect(orders.has(line.order_id ?? "")).toBe(true);
        expect(products.has(line.product_id ?? "")).toBe(true);
      }
      expect(members[0]).toMatchInlineSnapshot(`
        {
          "contact_id": "17c0b62fddab63abf98b7ec9aa2dbc7d",
          "email_address": "austen_mcglynn@mail.example",
          "email_client": "",
          "email_type": "html",
          "full_name": "Austen McGlynn",
          "id": "e3a42e48c7450fa254a52ad9394bfcb0",
          "interests": Map {
            "0e4a7c1b9f" => true,
            "7d2b9e6a13" => true,
            "a95c3f0e27" => false,
          },
          "ip_opt": "243.90.253.111",
          "ip_signup": "243.55.66.213",
          "key": "4f1c2a9b7e:e3a42e48c7450fa254a52ad9394bfcb0",
          "language": "en",
          "last_changed": 2026-11-28T14:28:00.000Z,
          "list_id": "4f1c2a9b7e",
          "location": {
            "country_code": "DE",
            "dstoff": 0,
            "gmtoff": 0,
            "latitude": 0,
            "longitude": 0,
            "region": "",
            "timezone": "",
          },
          "member_rating": 3,
          "merge_fields": Map {
            "FNAME" => "Austen",
            "LNAME" => "McGlynn",
            "ADDRESS" => "",
            "PHONE" => "",
            "BIRTHDAY" => "",
          },
          "source": "Hosted Signup Form",
          "stats": {
            "avg_click_rate": 0.06,
            "avg_open_rate": 0.09,
          },
          "status": "subscribed",
          "tags": [],
          "tags_count": 0,
          "timestamp_opt": 2026-11-28T14:28:00.000Z,
          "timestamp_signup": 2026-11-28T14:28:00.000Z,
          "unique_email_id": "e8fd41202f",
          "vip": false,
          "web_id": 500000n,
        }
      `);
    }),
  );
});
