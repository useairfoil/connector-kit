import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref } from "effect";

import type { SurveyMonkeyClientService } from "../client/client";
import type { Context } from "./context";

import { AnswerSchema, ResponseApi, ResponseSchema } from "../schemas/responses";
import {
  type AnswersApi,
  DetailsApi,
  OptionSchema,
  PageSchema,
  QuestionSchema,
  SurveySchema,
} from "../schemas/surveys";
import { daily, hash } from "./shared";

const interval = Duration.hours(1);
// The survey list shows changes about 10 minutes late, and its times are
// rounded to the minute.
const overlap = Duration.minutes(30);
const responsesPageSize = 100;

type Response = typeof ResponseApi.Type;
type Details = typeof DetailsApi.Type;

/** Response time filters take UTC without an offset. */
const filterTime = (date: Date) => date.toISOString().slice(0, 19);

const responseRows = (responses: ReadonlyArray<Response>) =>
  responses.map(({ pages: _, ...response }) => response);

const answerRows = (responses: ReadonlyArray<Response>) =>
  responses.flatMap((response) =>
    response.pages.flatMap((page) =>
      page.questions.flatMap((question) =>
        question.answers.map((answer, index) => ({
          key: `${response.id}:${question.id}:${index}`,
          response_id: response.id,
          survey_id: response.survey_id,
          page_id: page.id,
          question_id: question.id,
          variable_id: question.variable_id,
          ...answer,
          date_modified: response.date_modified,
        })),
      ),
    ),
  );

const optionRows = (surveyId: string, questionId: string, answers: typeof AnswersApi.Type) => {
  const option =
    (kind: string, colId?: string) => (item: NonNullable<typeof answers.choices>[number]) => ({
      key: [questionId, colId, item.id].filter(Boolean).join(":"),
      ...item,
      kind,
      col_id: colId,
      question_id: questionId,
      survey_id: surveyId,
    });
  return [
    ...(answers.choices ?? []).map(option("choice")),
    ...(answers.rows ?? []).map(option("row")),
    ...(answers.cols ?? []).flatMap(({ choices, ...col }) => [
      option("col")(col),
      ...(choices ?? []).map(option("choice", col.id)),
    ]),
    ...(answers.other === undefined ? [] : [option("other")(answers.other)]),
  ];
};

const detailRows = ({ pages, ...survey }: Details) => ({
  survey,
  pages: pages.map(({ questions: _, ...page }) => ({ ...page, survey_id: survey.id })),
  questions: pages.flatMap((page) =>
    page.questions.map(({ answers: _, ...question }) => ({
      ...question,
      page_id: page.id,
      survey_id: survey.id,
    })),
  ),
  options: pages.flatMap((page) =>
    page.questions.flatMap((question) =>
      question.answers === undefined ? [] : optionRows(survey.id, question.id, question.answers),
    ),
  ),
});

/** Every response of a survey changed in the window, oldest first. */
const readResponses = (
  client: SurveyMonkeyClientService,
  surveyId: string,
  window: { readonly start?: Date; readonly end?: Date },
) =>
  client.list(ResponseApi, `/surveys/${surveyId}/responses/bulk`, {
    per_page: responsesPageSize,
    simple: true,
    sort_by: "date_modified",
    sort_order: "ASC",
    ...(window.start && { start_modified_at: filterTime(window.start) }),
    ...(window.end && { end_modified_at: filterTime(window.end) }),
  });

/**
 * Backfill reads one survey at a time. The cursor is the survey IDs left,
 * read once at the start so a survey that changes can't be skipped.
 */
const backfill = <Row extends object>(
  { client, surveys }: Context,
  rows: (responses: ReadonlyArray<Response>) => ReadonlyArray<Row>,
) =>
  Fetch.page({
    pageCursor: Cursor.string(),
    cutoff: Cursor.isoDateTime(),
    fetch: ({ pageCursor, cutoff }) =>
      Effect.gen(function* () {
        const ids =
          typeof pageCursor === "string"
            ? pageCursor.split(",")
            : (yield* surveys).map(({ id }) => id);
        const [first, ...rest] = ids;
        if (first === undefined) return { rows: [], hasMore: false };
        const responses = yield* readResponses(client, first, {
          end: new Date(cutoff),
        });
        return { rows: rows(responses), nextPageCursor: rest.join(","), hasMore: rest.length > 0 };
      }),
  });

type Known = {
  readonly modified: Date;
  readonly responses: number | null | undefined;
  readonly details: Details;
};

/**
 * One hourly feed for surveys and their responses, sharing one read of the
 * survey list. A survey's `date_modified` moves when it is edited and when it
 * gets responses, so only those surveys are read:
 *
 * - details, when the survey is new, or changed without new responses
 * - responses, from just before its last `date_modified`
 *
 * Once a day, the feed reads every survey, since an edited response may not
 * move `date_modified`. The cursor is the time of that daily read.
 */
export const surveyFeed = Effect.fnUntraced(function* (context: Context) {
  const { client, surveys } = context;
  const known = yield* Ref.make(new Map<string, Known>());
  const sent = yield* Ref.make(Option.none<string>());

  const check = Effect.asVoid(surveys);

  const Surveys = Resource.entity({
    name: "surveys",
    rowSchema: SurveySchema,
    version: "readAt",
    check,
  });
  const Pages = Resource.entity({
    name: "survey_pages",
    rowSchema: PageSchema,
    version: "readAt",
    check,
  });
  const Questions = Resource.entity({
    name: "survey_questions",
    rowSchema: QuestionSchema,
    version: "readAt",
    check,
  });
  const Options = Resource.entity({
    name: "question_options",
    rowSchema: OptionSchema,
    version: "readAt",
    check,
  });
  const Responses = Resource.entity({
    name: "responses",
    rowSchema: ResponseSchema,
    version: "date_modified",
    check,
    backfill: backfill(context, responseRows),
  });
  const Answers = Resource.entity({
    name: "response_answers",
    rowSchema: AnswerSchema,
    version: "date_modified",
    check,
    backfill: backfill(context, answerRows),
  });

  const changes = Fetch.feed({
    resources: [Surveys, Pages, Questions, Options, Responses, Answers],
    cursor: Cursor.isoDateTime(),
    interval,
    fetch: ({ cursor, selected }) =>
      Effect.gen(function* () {
        const now = yield* DateTime.nowAsDate;
        const lastDaily = new Date(cursor);
        const isDaily = now.getTime() - lastDaily.getTime() >= Duration.toMillis(daily);
        const list = yield* surveys;
        const previous = yield* Ref.get(known);

        const reads = yield* Effect.forEach(list, (survey) =>
          Effect.gen(function* () {
            const before = previous.get(survey.id);
            const moved = before === undefined || before.modified < survey.date_modified;
            const edited =
              before === undefined ||
              isDaily ||
              (moved && before.responses === survey.response_count);
            const details =
              before !== undefined && !edited
                ? before.details
                : yield* client.get(DetailsApi, `/surveys/${survey.id}/details`);
            // After a restart nothing is known, so read from the last daily read.
            const since = isDaily || before === undefined ? lastDaily : before.modified;
            const responses =
              isDaily || moved
                ? yield* readResponses(client, survey.id, {
                    start: new Date(since.getTime() - Duration.toMillis(overlap)),
                  })
                : [];
            return { survey, details, edited, responses };
          }),
        );

        const readAt = yield* DateTime.nowAsDate;
        // The list has newer counts than details read earlier.
        const surveyRows = reads.map(({ survey, details }) => {
          const { pages: _, ...row } = details;
          return {
            ...row,
            date_modified: survey.date_modified,
            response_count: survey.response_count ?? row.response_count,
          };
        });
        const nextHash = hash(surveyRows);
        // Saved before the rows are ingested. A failed ingest parks the feed
        // until restart, which clears these, so no change is lost.
        const previousHash = yield* Ref.getAndSet(sent, Option.some(nextHash));
        yield* Ref.set(
          known,
          new Map(
            reads.map(({ survey, details }) => [
              survey.id,
              { modified: survey.date_modified, responses: survey.response_count, details },
            ]),
          ),
        );

        const detailed = reads
          .filter((read) => read.edited)
          .map(({ details }) => detailRows(details));
        const responses = reads.flatMap((read) => read.responses);
        const withReadAt = <Row>(rows: ReadonlyArray<Row>) =>
          rows.map((row) => ({ ...row, readAt }));
        return {
          rows: {
            surveys:
              selected.has("surveys") && !Option.contains(previousHash, nextHash)
                ? withReadAt(surveyRows)
                : [],
            survey_pages: selected.has("survey_pages")
              ? withReadAt(detailed.flatMap((d) => d.pages))
              : [],
            survey_questions: selected.has("survey_questions")
              ? withReadAt(detailed.flatMap((d) => d.questions))
              : [],
            question_options: selected.has("question_options")
              ? withReadAt(detailed.flatMap((d) => d.options))
              : [],
            responses: selected.has("responses") ? responseRows(responses) : [],
            response_answers: selected.has("response_answers") ? answerRows(responses) : [],
          },
          cursor: isDaily ? now.toISOString() : cursor,
        };
      }),
  });

  return { resources: [Surveys, Pages, Questions, Options, Responses, Answers] as const, changes };
});
