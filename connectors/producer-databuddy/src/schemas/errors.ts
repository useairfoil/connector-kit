import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { anonymousId, eventFields, field, path, sessionId } from "./shared";

export const ErrorSchema = Schema.Struct({
  ...eventFields,
  anonymous_id: anonymousId,
  session_id: sessionId,
  path,
  error_type: field(Schema.String, "Error class, such as TypeError."),
  message: field(Schema.String, "Error message."),
  filename: field(Schema.NullOr(Schema.String), "Script URL."),
  lineno: field(Schema.NullOr(Schema.Int), "Line number."),
  colno: field(Schema.NullOr(Schema.Int), "Column number."),
  stack: field(Schema.NullOr(Schema.String), "Stack trace."),
})
  .pipe(Schema.encodeKeys({ id: "row_id" }))
  .annotate({ description: "Databuddy JavaScript errors. Needs the Hobby plan or above." })
  .pipe(Iceberg.identifier("id"));

export type ErrorRow = Schema.Schema.Type<typeof ErrorSchema>;
