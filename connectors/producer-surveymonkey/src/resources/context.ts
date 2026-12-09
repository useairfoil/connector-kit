import type { ConnectorError } from "@useairfoil/connector-kit";

import { Duration, Effect, Exit, Schema } from "effect";

import type { SurveyMonkeyClientService } from "../client/client";

import { Id, Optional, Time } from "../schemas/shared";

// Daily tables read these parent lists at about the same time. One read
// serves them all, which matters with 500 calls a day.
const shared = <A, R>(read: Effect.Effect<A, ConnectorError, R>) =>
  Effect.cachedWithTTL(read, (exit) => (Exit.isSuccess(exit) ? Duration.minutes(30) : 0));

const SurveyListItem = Schema.Struct({
  id: Schema.String,
  date_modified: Time,
  response_count: Optional(Schema.Int),
});

const CollectorListItem = Schema.Struct({
  id: Schema.String,
  type: Schema.String,
  date_modified: Optional(Schema.String),
  response_count: Optional(Schema.Int),
});

const MessageListItem = Schema.Struct({ id: Id });

export type Context = Effect.Success<ReturnType<typeof makeContext>>;

export const makeContext = Effect.fnUntraced(function* (client: SurveyMonkeyClientService) {
  const surveys = yield* shared(
    client.list(SurveyListItem, "/surveys", { include: "date_modified,response_count" }),
  );
  const collectors = yield* shared(
    surveys.pipe(
      Effect.flatMap((items) =>
        Effect.forEach(items, (survey) =>
          client
            .list(CollectorListItem, `/surveys/${survey.id}/collectors`, {
              include: "type,date_modified,response_count",
            })
            .pipe(Effect.map((list) => list.map((item) => ({ ...item, survey_id: survey.id })))),
        ),
      ),
      Effect.map((lists) => lists.flat()),
    ),
  );
  // Only email and SMS collectors have messages.
  const messages = yield* shared(
    collectors.pipe(
      Effect.flatMap((items) =>
        Effect.forEach(
          items.filter((item) => item.type === "email" || item.type === "sms"),
          (collector) =>
            client
              .list(MessageListItem, `/collectors/${collector.id}/messages`)
              .pipe(
                Effect.map((list) => list.map((item) => ({ ...item, collector_id: collector.id }))),
              ),
        ),
      ),
      Effect.map((lists) => lists.flat()),
    ),
  );
  return { client, surveys, collectors, messages };
});
