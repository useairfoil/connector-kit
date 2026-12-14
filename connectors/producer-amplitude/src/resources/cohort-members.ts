import { ConnectorError, Resource } from "@useairfoil/connector-kit";
import { Effect, Schedule, Schema } from "effect";

import type { AmplitudeClientService } from "../client/client";

import { CohortMemberSchema } from "../schemas/cohorts";
import { daily, snapshot } from "./shared";

const StatusSchema = Schema.Struct({ request_id: Schema.String, async_status: Schema.String });

// The file format isn't documented, and Free plans can't download, so this is
// untested: CSV with a header that has `amplitude_id` and `user_id` columns.
const parse = (cohortId: string, file: string) => {
  const [header = "", ...lines] = file.split("\n").filter((line) => line.trim() !== "");
  const columns = header.split(",").map((name) => name.replaceAll('"', "").trim());

  const at = (name: string) => columns.indexOf(name);

  return Effect.forEach(lines, (line) => {
    const values = line.split(",").map((value) => value.replaceAll('"', "").trim());

    const amplitudeId = values[at("amplitude_id")];
    return amplitudeId === undefined || !/^\d+$/.test(amplitudeId)
      ? Effect.fail(new ConnectorError({ message: `Unexpected cohort file line: ${line}` }))
      : Effect.succeed({
          id: `${cohortId}:${amplitudeId}`,
          cohort_id: cohortId,
          amplitude_id: BigInt(amplitudeId),
          user_id: values[at("user_id")] || null,
        });
  });
};

const members = (client: AmplitudeClientService, cohortId: string) =>
  client
    .json(StatusSchema, {
      api: "analytics",
      path: `/api/5/cohorts/request/${cohortId}`,
      params: { props: 0 },
    })
    .pipe(
      Effect.flatMap(({ request_id }) =>
        client
          .json(StatusSchema, {
            api: "analytics",
            path: `/api/5/cohorts/request-status/${request_id}`,
          })
          .pipe(
            Effect.repeat({
              // Stops waiting after about 10 minutes.
              schedule: Schedule.spaced("10 seconds").pipe(Schedule.upTo({ times: 60 })),
              until: (status) => status.async_status === "JOB COMPLETED",
            }),
            Effect.andThen(
              client.text({ api: "analytics", path: `/api/5/cohorts/request/${request_id}/file` }),
            ),
          ),
      ),
      Effect.flatMap((file) => parse(cohortId, file)),
    );

export const makeCohortMembers = Effect.fnUntraced(function* (
  client: AmplitudeClientService,
  cohortIds: ReadonlyArray<string>,
) {
  const { changes } = yield* snapshot(
    Effect.forEach(cohortIds, (id) => members(client, id)).pipe(Effect.map((all) => all.flat())),
    daily,
  );

  return Resource.entity({
    name: "cohort_members",
    rowSchema: CohortMemberSchema,
    version: "readAt",
    // A download costs 1 of 500 a month, so the check only checks access.
    check: client
      .json(Schema.Unknown, { api: "analytics", path: "/api/3/cohorts/usage" })
      .pipe(Effect.asVoid),
    changes,
  });
});
