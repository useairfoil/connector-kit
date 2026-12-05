import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { BookingSchema } from "../src/schemas/bookings";
import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-calcom Iceberg schemas", () => {
  it.effect("compiles every table with its key", () =>
    Effect.gen(function* () {
      const keys = yield* Effect.forEach(Object.entries(tableSchemas), ([name, schema]) =>
        compile(name, schema).pipe(
          Effect.map(({ schema }) =>
            schema.fields
              .filter((field) => schema["identifier-field-ids"]?.includes(field.id))
              .map((field) => `${name}.${field.name}`),
          ),
        ),
      );

      expect(keys.flat()).toMatchInlineSnapshot(`
        [
          "bookings.uid",
          "event_types.id",
          "schedules.id",
          "out_of_office.id",
          "users.id",
          "teams.id",
          "team_memberships.id",
          "workflows.id",
          "contacts.id",
          "contact_tags.id",
          "calendars.id",
          "conferencing_apps.id",
          "events.uuid",
          "event_registrations.registrationId",
          "attributes.id",
          "routing_forms.id",
          "routing_form_responses.id",
          "booking_references.id",
          "video_sessions.id",
          "video_recordings.id",
          "event_type_history.id",
          "webhooks.id",
        ]
      `);
    }),
  );

  it.effect("compiles bookings with the Iceberg types", () =>
    Effect.gen(function* () {
      const { schema } = yield* compile("bookings", BookingSchema);

      expect(
        schema.fields.map(
          ({ name, required, type }) =>
            `${name}${required ? "" : "?"}: ${typeof type === "string" ? type : type.type}`,
        ),
      ).toMatchInlineSnapshot(`
        [
          "uid: string",
          "id?: long",
          "title?: string",
          "description?: string",
          "status?: string",
          "start?: timestamptz",
          "end?: timestamptz",
          "duration?: double",
          "eventType?: struct",
          "eventUuid?: string",
          "location?: string",
          "absentHost?: boolean",
          "hosts?: list",
          "attendees?: list",
          "guests?: list",
          "cancellationReason?: string",
          "cancelledByEmail?: string",
          "reschedulingReason?: string",
          "rescheduledByEmail?: string",
          "rescheduledFromUid?: string",
          "rescheduledToUid?: string",
          "recurringBookingUid?: string",
          "icsUid?: string",
          "rating?: double",
          "bookingFieldsResponses?: string",
          "metadata?: string",
          "createdAt?: timestamptz",
          "updatedAt?: timestamptz",
          "version?: timestamptz",
        ]
      `);
    }),
  );
});
