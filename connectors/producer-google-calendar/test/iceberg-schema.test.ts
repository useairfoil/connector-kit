import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { EventSchema } from "../src/schemas/events";
import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-google-calendar Iceberg schemas", () => {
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
          "calendars.id",
          "events.id",
          "event_instances.id",
          "acl_rules.id",
          "settings.id",
          "colors.id",
        ]
      `);
    }),
  );

  it.effect("compiles events with the Iceberg types", () =>
    Effect.gen(function* () {
      const { schema } = yield* compile("events", EventSchema);

      expect(
        schema.fields.map(
          ({ name, required, type }) =>
            `${name}${required ? "" : "?"}: ${typeof type === "string" ? type : type.type}`,
        ),
      ).toMatchInlineSnapshot(`
        [
          "id: string",
          "calendarId?: string",
          "eventId?: string",
          "iCalUid?: string",
          "status?: string",
          "eventType?: string",
          "htmlLink?: string",
          "summary?: string",
          "description?: string",
          "location?: string",
          "colorId?: string",
          "eventLabelId?: string",
          "creator?: struct",
          "organizer?: struct",
          "start?: timestamptz",
          "end?: timestamptz",
          "allDay?: boolean",
          "startTimeZone?: string",
          "endTimeZone?: string",
          "endTimeUnspecified?: boolean",
          "recurrence?: list",
          "recurringEventId?: string",
          "originalStartTime?: timestamptz",
          "transparency?: string",
          "visibility?: string",
          "sequence?: long",
          "attendees?: list",
          "attendeesOmitted?: boolean",
          "privateProperties?: map",
          "sharedProperties?: map",
          "hangoutLink?: string",
          "conference?: struct",
          "guestsCanInviteOthers?: boolean",
          "guestsCanModify?: boolean",
          "guestsCanSeeOtherGuests?: boolean",
          "privateCopy?: boolean",
          "locked?: boolean",
          "reminders?: struct",
          "source?: struct",
          "attachments?: list",
          "workingLocation?: struct",
          "outOfOffice?: struct",
          "focusTime?: struct",
          "birthday?: struct",
          "created?: timestamptz",
          "updated?: timestamptz",
          "version?: timestamptz",
          "_af_deleted?: boolean",
        ]
      `);
    }),
  );
});
