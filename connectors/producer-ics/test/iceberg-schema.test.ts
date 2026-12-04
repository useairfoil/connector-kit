import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { EventSchema } from "../src/schemas/events";

describe("producer-ics Iceberg schemas", () => {
  it.effect("compiles events with an id key and the Iceberg types", () =>
    Effect.gen(function* () {
      const request = yield* Iceberg.makeCreateTableRequest(EventSchema, {
        name: "events",
        location: "s3://warehouse/events",
      });

      expect(
        request.schema.fields
          .filter((field) => request.schema["identifier-field-ids"]?.includes(field.id))
          .map((field) => field.name),
      ).toEqual(["id"]);
      expect(
        request.schema.fields.map(
          ({ name, required, type }) =>
            `${name}${required ? "" : "?"}: ${typeof type === "string" ? type : type.type}`,
        ),
      ).toMatchInlineSnapshot(`
        [
          "id: string",
          "calendarId?: string",
          "uid?: string",
          "recurrenceId?: timestamptz",
          "summary?: string",
          "description?: string",
          "location?: string",
          "url?: string",
          "status?: string",
          "transparency?: string",
          "classification?: string",
          "start?: timestamptz",
          "end?: timestamptz",
          "allDay?: boolean",
          "timeZone?: string",
          "recurrenceRule?: string",
          "recurrenceDates?: list",
          "exceptionDates?: list",
          "organizer?: struct",
          "attendees?: list",
          "categories?: list",
          "sequence?: long",
          "createdAt?: timestamptz",
          "lastModifiedAt?: timestamptz",
          "readAt?: timestamptz",
        ]
      `);
    }),
  );
});
