import { describe, expect, it } from "@effect/vitest";
import { Effect } from "effect";
import { TestClock } from "effect/testing";

import { details, response, surveyListItem } from "./fixtures";
import { type Call, makeConnector } from "./helpers";

const start = Date.parse("2026-12-09T12:00:00Z");
const hour = 60 * 60 * 1000;
const selected = new Set([
  "surveys",
  "survey_pages",
  "survey_questions",
  "question_options",
  "responses",
  "response_answers",
]);

describe("survey feed", () => {
  it.effect("reads details and responses only for surveys that changed", () =>
    Effect.gen(function* () {
      yield* TestClock.setTime(start);
      let list = surveyListItem("2026-12-09T11:53:00", 0);
      const respond = ({ path }: Call) =>
        path === "/surveys"
          ? [list]
          : path.endsWith("/details")
            ? details
            : path.endsWith("/responses/bulk")
              ? [response]
              : [];
      const { connector, takeCalls } = yield* makeConnector(respond);
      const feed = connector.changes;
      if (feed === undefined) return expect.fail("no feed");
      const cursor = new Date(start).toISOString();
      const run = Effect.gen(function* () {
        const { rows } = yield* feed.fetch({ cursor, selected });
        const counts = Object.fromEntries(
          Object.entries(rows).map(([name, items]) => [name, items.length]),
        );
        return { counts, calls: yield* takeCalls };
      });

      // First read after start: everything about the survey.
      expect(yield* run).toMatchInlineSnapshot(`
        {
          "calls": [
            "/surveys",
            "/surveys/424289068/details",
            "/surveys/424289068/responses/bulk",
          ],
          "counts": {
            "question_options": 2,
            "response_answers": 1,
            "responses": 1,
            "survey_pages": 1,
            "survey_questions": 1,
            "surveys": 1,
          },
        }
      `);

      // Nothing changed.
      yield* TestClock.adjust(hour);
      expect(yield* run).toMatchInlineSnapshot(`
        {
          "calls": [
            "/surveys",
          ],
          "counts": {
            "question_options": 0,
            "response_answers": 0,
            "responses": 0,
            "survey_pages": 0,
            "survey_questions": 0,
            "surveys": 0,
          },
        }
      `);

      // New responses: no details, but the survey row has the new count.
      list = surveyListItem("2026-12-09T13:20:00", 1);
      yield* TestClock.adjust(hour);
      expect(yield* run).toMatchInlineSnapshot(`
        {
          "calls": [
            "/surveys",
            "/surveys/424289068/responses/bulk",
          ],
          "counts": {
            "question_options": 0,
            "response_answers": 1,
            "responses": 1,
            "survey_pages": 0,
            "survey_questions": 0,
            "surveys": 1,
          },
        }
      `);

      // Edited without new responses: details again.
      list = surveyListItem("2026-12-09T14:10:00", 1);
      yield* TestClock.adjust(hour);
      expect(yield* run).toMatchInlineSnapshot(`
        {
          "calls": [
            "/surveys",
            "/surveys/424289068/details",
            "/surveys/424289068/responses/bulk",
          ],
          "counts": {
            "question_options": 2,
            "response_answers": 1,
            "responses": 1,
            "survey_pages": 1,
            "survey_questions": 1,
            "surveys": 1,
          },
        }
      `);
    }),
  );
});
