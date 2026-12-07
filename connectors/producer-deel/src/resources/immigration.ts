import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema, Struct } from "effect";

import {
  ImmigrationCaseFields,
  ImmigrationCaseSchema,
  ImmigrationNoteFields,
  ImmigrationNoteSchema,
} from "../schemas/immigration";
import { perParentRows, perParentSnapshot, type ResourceContext, snapshot } from "./shared";

const cursor = { kind: "cursor", size: 100 } as const;

const cases = ({ client }: ResourceContext) =>
  client.list(Schema.Struct(ImmigrationCaseFields), "/immigration/client/cases", {
    paging: cursor,
  });

export const makeImmigrationCases = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "immigration_cases",
    rowSchema: ImmigrationCaseSchema,
    version: "readAt",
    ...(yield* snapshot(cases(context))),
  });
});

export const makeImmigrationNotes = Effect.fnUntraced(function* (context: ResourceContext) {
  const read = perParentRows(cases(context), (immigrationCase) =>
    context.client
      .listIfFound(
        Schema.Struct(ImmigrationNoteFields).mapFields(Struct.omit(["case_id"])),
        "/immigration/notes",
        { params: { case_id: immigrationCase.id }, paging: cursor },
      )
      .pipe(Effect.map((rows) => rows.map((row) => ({ ...row, case_id: immigrationCase.id })))),
  );
  return Resource.entity({
    name: "immigration_notes",
    rowSchema: ImmigrationNoteSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});
