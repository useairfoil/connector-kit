import { ConnectorError, Cursor, Fetch } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Exit, Option, Ref, Schema } from "effect";
import { createHash } from "node:crypto";

import type { CalcomClientService } from "../client/client";
import type { CalcomConfig } from "../manifest";

import { Long } from "../schemas/shared";
import { TeamFields } from "../schemas/teams";

/** `cal-api-version` values. Each endpoint has its own. */
export const apiVersion = {
  bookings: "2026-05-01",
  events: "2026-05-01",
  eventTypes: "2026-06-12",
  schedules: "2024-06-11",
  workflows: "2026-09-22",
} as const;

export const hourly = Duration.hours(1);
export const changesInterval = Duration.minutes(5);
// A row can commit after a later one was read, with an older update time, so
// each read starts a bit early.
export const changesOverlap = Duration.minutes(5);

const TeamApiSchema = Schema.Struct(TeamFields);

export type ResourceContext = {
  readonly client: CalcomClientService;
  readonly scope: CalcomConfig["scope"];
  /** Path under `/v2/organizations/{orgId}`. Fails without organization scope. */
  readonly orgPath: (path: string) => Effect.Effect<string, ConnectorError>;
  /** The user's teams, or every team in the organization. */
  readonly teams: Effect.Effect<
    ReadonlyArray<Schema.Schema.Type<typeof TeamApiSchema>>,
    ConnectorError
  >;
};

const MeSchema = Schema.Struct({ organizationId: Schema.NullOr(Long) });

export const makeContext = Effect.fnUntraced(function* (
  client: CalcomClientService,
  scope: CalcomConfig["scope"],
) {
  // The org ID never changes, so one good read is enough.
  const organizationId = yield* client.one(MeSchema, "/v2/me").pipe(
    Effect.flatMap(({ organizationId }) =>
      organizationId === null
        ? Effect.fail(
            new ConnectorError({
              message: "The API key's user is not in a Cal.com organization",
            }),
          )
        : Effect.succeed(organizationId),
    ),
    Effect.cachedWithTTL((exit) => (Exit.isSuccess(exit) ? Duration.infinity : Duration.zero)),
  );
  const orgPath = (path: string) =>
    scope === "organization"
      ? organizationId.pipe(Effect.map((id) => `/v2/organizations/${id}${path}`))
      : Effect.fail(
          new ConnectorError({
            message: "This table needs CALCOM_SCOPE=organization",
          }),
        );
  const teams =
    scope === "organization"
      ? orgPath("/teams").pipe(
          Effect.flatMap((path) =>
            client.list(TeamApiSchema, path, {
              paging: { kind: "offset", size: 250 },
            }),
          ),
        )
      : client.list(TeamApiSchema, "/v2/teams");
  return { client, scope, orgPath, teams } satisfies ResourceContext;
});

const hash = (rows: ReadonlyArray<object>) =>
  createHash("sha256")
    .update(JSON.stringify(rows, (_, value) => (typeof value === "bigint" ? `${value}` : value)))
    .digest("hex");

/**
 * Lists without an update filter are read in full every hour. All rows of one
 * read share `readAt`. A list that didn't change since the last read sends
 * nothing, so the rows keep their `readAt`.
 */
export const snapshot = Effect.fnUntraced(function* <Row extends object>(
  read: Effect.Effect<ReadonlyArray<Row>, ConnectorError>,
) {
  const sent = yield* Ref.make(Option.none<string>());
  return {
    check: read.pipe(Effect.asVoid),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: hourly,
      fetch: () =>
        Effect.gen(function* () {
          const rows = yield* read;
          const readAt = yield* DateTime.nowAsDate;
          const next = hash(rows);
          // Saved before the rows are ingested. A failed ingest parks the
          // resource until restart, which clears this, so no change is lost.
          const previous = yield* Ref.getAndSet(sent, Option.some(next));
          return {
            rows: Option.contains(previous, next) ? [] : rows.map((row) => ({ ...row, readAt })),
            cursor: yield* Cursor.nowIsoDateTime,
          };
        }),
    }),
  };
});
