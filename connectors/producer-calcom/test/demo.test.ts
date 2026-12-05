import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { BookingSchema } from "../src/schemas/bookings";
import { EventTypeSchema } from "../src/schemas/event-types";
import { EventRegistrationSchema, EventSchema } from "../src/schemas/events";
import { RoutingFormResponseSchema, RoutingFormSchema } from "../src/schemas/routing";
import { UserSchema } from "../src/schemas/teams";
import {
  BookingReferenceSchema,
  VideoRecordingSchema,
  VideoSessionSchema,
} from "../src/schemas/video";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte. The setup has about 100 rows, so 400 bytes adds one
// chunk of groups. Groups start 30 days ahead, so this reaches past meetings.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });
  yield* Demo.run(demo, { bytes: 400, seed: 42, now, groupsPerChunk: 400 }).pipe(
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

describe("Cal.com demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { count, rows } = yield* generate;
      const bookings = rows("bookings", BookingSchema);
      const bookingUids = new Set(bookings.map((booking) => booking.uid));
      const eventTypes = new Set(rows("event_types", EventTypeSchema).map((row) => row.id));
      const users = new Set(rows("users", UserSchema).map((row) => row.id));
      const forms = new Set(rows("routing_forms", RoutingFormSchema).map((row) => row.id));
      const events = new Set(rows("events", EventSchema).map((row) => row.uuid));

      expect(Object.keys(tableSchemas).filter((name) => count(name) === 0)).toEqual([]);
      expect(bookingUids.size).toBe(bookings.length);
      for (const booking of bookings) {
        expect(eventTypes.has(booking.eventType.id)).toBe(true);
        expect(booking.hosts.every((host) => users.has(host.id))).toBe(true);
        expect(booking.createdAt <= now).toBe(true);
      }
      for (const response of rows("routing_form_responses", RoutingFormResponseSchema)) {
        expect(forms.has(response.formId)).toBe(true);
        expect(bookingUids.has(response.routedToBookingUid ?? "")).toBe(true);
      }
      for (const guest of rows("event_registrations", EventRegistrationSchema)) {
        expect(events.has(guest.eventUuid)).toBe(true);
      }
      for (const [name, schema] of [
        ["booking_references", BookingReferenceSchema],
        ["video_sessions", VideoSessionSchema],
        ["video_recordings", VideoRecordingSchema],
      ] as const) {
        expect(rows(name, schema).every((row) => bookingUids.has(row.bookingUid))).toBe(true);
      }
      const sessions = new Set(rows("video_sessions", VideoSessionSchema).map((row) => row.room));
      for (const recording of rows("video_recordings", VideoRecordingSchema)) {
        expect(sessions.has(recording.roomName)).toBe(true);
      }
      expect(bookings[0]).toMatchInlineSnapshot(`
        {
          "absentHost": false,
          "attendees": [
            {
              "absent": false,
              "email": "hal.zboncak@northwind.example",
              "language": "en",
              "name": "Hal Zboncak",
              "timeZone": "Europe/London",
            },
          ],
          "bookingFieldsResponses": "{"name":"Hal Zboncak","email":"hal.zboncak@northwind.example","notes":""}",
          "cancellationReason": "We picked another time with the team.",
          "cancelledByEmail": "hal.zboncak@northwind.example",
          "createdAt": 2026-11-29T01:18:00.000Z,
          "description": "",
          "duration": 45,
          "end": 2026-12-31T13:45:00.000Z,
          "eventType": {
            "id": 1427703n,
            "slug": "demo",
          },
          "eventUuid": null,
          "guests": [],
          "hosts": [
            {
              "email": "daniel@acme.example",
              "id": 1302002n,
              "name": "Daniel Okafor",
              "timeZone": "Europe/London",
              "username": "daniel",
            },
          ],
          "id": 9100000n,
          "location": "https://meet.google.com/boy-erfn-clt",
          "metadata": "{}",
          "start": 2026-12-31T13:00:00.000Z,
          "status": "cancelled",
          "title": "Product demo between Daniel Okafor and Hal Zboncak",
          "uid": "55tCKEM5X4oEYteXKLfzfZ",
          "updatedAt": 2026-12-01T00:00:00.000Z,
          "version": 2026-12-01T00:00:00.000Z,
        }
      `);
    }),
  );
});
