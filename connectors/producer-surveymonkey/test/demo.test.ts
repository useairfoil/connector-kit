import { describe, expect, it } from "@effect/vitest";
import { Demo, Ingestor } from "@useairfoil/connector-kit";
import { Effect, Layer, Ref, Schema } from "effect";

import { demo } from "../src/demo";
import { CollectorSchema, RecipientSchema } from "../src/schemas/collectors";
import { ContactSchema } from "../src/schemas/contacts";
import { AnswerSchema, ResponseSchema } from "../src/schemas/responses";
import { OptionSchema, QuestionSchema, SurveySchema } from "../src/schemas/surveys";
import { tableSchemas } from "../src/tables";

const now = new Date("2026-12-01T00:00:00.000Z");

// Each row counts as a byte, so this writes the account rows and a few dozen surveys.
const generate = Effect.gen(function* () {
  const written = yield* Ref.make<ReadonlyArray<Ingestor.IngestOptions>>([]);
  const layer = Layer.succeed(Ingestor.Ingestor)({
    ingest: (options) =>
      Ref.update(written, (all) => [...all, options]).pipe(
        Effect.as({ rows: options.batch.rows.length, bytes: options.batch.rows.length }),
      ),
  });
  yield* Demo.run(demo, { bytes: 6000, seed: 42, now, groupsPerChunk: 10 }).pipe(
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

describe("SurveyMonkey demo", () => {
  it.effect("writes every table, with links between them", () =>
    Effect.gen(function* () {
      const { count, rows } = yield* generate;
      const ids = <S extends Schema.Top>(
        name: string,
        schema: S,
        key: (row: S["Type"]) => string,
      ) => new Set(rows(name, schema).map(key));
      const surveys = ids("surveys", SurveySchema, (row) => row.id);
      const questions = ids("survey_questions", QuestionSchema, (row) => row.id);
      const options = ids("question_options", OptionSchema, (row) => row.id);
      const responses = rows("responses", ResponseSchema);
      const responseIds = new Set(responses.map((row) => row.id));
      const collectors = ids("collectors", CollectorSchema, (row) => row.id);
      const recipients = ids("message_recipients", RecipientSchema, (row) => row.id);
      const answers = rows("response_answers", AnswerSchema);

      expect(Object.keys(tableSchemas).filter((name) => count(name) === 0)).toEqual([]);
      expect(responses.every((row) => surveys.has(row.survey_id))).toBe(true);
      expect(responses.every((row) => collectors.has(row.collector_id ?? ""))).toBe(true);
      expect(responses.every((row) => !row.recipient_id || recipients.has(row.recipient_id))).toBe(
        true,
      );
      expect(
        answers.every(
          (row) =>
            responseIds.has(row.response_id) &&
            questions.has(row.question_id) &&
            [row.choice_id, row.row_id].every((id) => !id || options.has(id)),
        ),
      ).toBe(true);
      expect(rows("contacts", ContactSchema)[0]).toMatchInlineSnapshot(`
        {
          "custom_fields": Map {
            "1" => "Daniel LLC",
            "2" => "Growth",
          },
          "email": "luz.smith@example.com",
          "first_name": "Luz",
          "id": "8456160572",
          "last_name": "Smith",
          "phone_number": undefined,
          "readAt": 2026-12-01T00:00:00.000Z,
          "status": "active",
        }
      `);
      expect(responses[0]).toMatchInlineSnapshot(`
        {
          "analyze_url": "https://www.surveymonkey.com/analyze/browse/xM6LxXlDV6WG4iH4AlC2SYYK8L11kuLGrgZqraNHd5GE?respondent_id=119268302278",
          "collection_mode": "default",
          "collector_id": "466606836",
          "custom_value": "",
          "custom_variables": Map {},
          "date_created": 2026-07-05T19:58:00.000Z,
          "date_modified": 2026-07-05T20:05:00.000Z,
          "email_address": "",
          "first_name": "",
          "id": "119268302278",
          "ip_address": "162.78.50.160",
          "language": "en",
          "last_name": "",
          "logic_path": "{}",
          "metadata": "{"contact":{}}",
          "page_path": "[]",
          "recipient_id": "7000000000",
          "response_status": "completed",
          "survey_id": "529236341",
          "total_time": 394,
        }
      `);
    }),
  );
});
