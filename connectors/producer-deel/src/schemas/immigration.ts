import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Optional, readAt, Timestamp } from "./shared";

export const ImmigrationCaseFields = {
  id: field(Schema.String, "ID."),
  status: field(
    Schema.String,
    "Current lifecycle status of the immigration case: `OPEN`, `CLOSED`, `ON_HOLD`.",
  ),
  closure: field(
    Schema.NullOr(
      Schema.Struct({
        note: field(Schema.NullOr(Schema.String), "Additional notes explaining the case closure."),
        reason: field(Schema.NullOr(Schema.String), "Reason why the immigration case was closed."),
      }),
    ),
    "Closure details of the case if the case has been closed.",
  ),
  process: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      name: field(Schema.String, "Human-readable name of the current process step."),
      status: field(
        Schema.Struct({
          id: field(Schema.NullOr(Schema.String), "ID."),
          name: field(Schema.NullOr(Schema.String), "Human-readable name of the process status."),
        }),
        "Current status of the process.",
      ),
    }),
    "Current active process associated with the case.",
  ),
  applicant: field(
    Schema.NullOr(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID."),
        name: field(Schema.String, "Full name of the applicant."),
      }),
    ),
    "Applicant associated with the immigration case.",
  ),
  case_type: field(
    Schema.Struct({
      id: field(Schema.String, "ID."),
      name: field(Schema.String, "Human-readable name of the case type."),
    }),
    "Type of immigration case.",
  ),
  created_at: field(Timestamp, "Timestamp indicating when the case was created."),
  updated_at: field(Timestamp, "Timestamp indicating when the case was last updated."),
};

export const ImmigrationCaseSchema = Schema.Struct({ ...ImmigrationCaseFields, readAt })
  .annotate({
    description: "Immigration cases, such as work visas, of the organization's workers.",
  })
  .pipe(Iceberg.identifier("id"));

export const ImmigrationNoteFields = {
  case_id: field(Schema.String, "Case in `immigration_cases`."),
  id: field(Schema.String, "ID of the note."),
  message: field(Schema.String, "Note content."),
  note_type: field(
    Schema.String,
    "Type of note: `EXTERNAL`, `USCIS_STATUS_UPDATE`, `CLIENT_SHARED`.",
  ),
  created_at: field(Timestamp, "UTC timestamp when the note was created."),
};

export const ImmigrationNoteSchema = Schema.Struct({ ...ImmigrationNoteFields, readAt })
  .annotate({ description: "Notes on immigration cases." })
  .pipe(Iceberg.identifier("id"));
