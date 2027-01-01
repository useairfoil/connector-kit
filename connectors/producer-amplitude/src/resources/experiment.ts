import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Schema, Stream } from "effect";

import type { AmplitudeClientService, Params } from "../client/client";

import {
  DeploymentFields,
  DeploymentSchema,
  ExperimentFields,
  ExperimentSchema,
  FlagFields,
  FlagSchema,
  FlagVersionSchema,
  HoldoutFields,
  HoldoutSchema,
  MutexGroupFields,
  MutexGroupSchema,
  VersionResponseSchema,
} from "../schemas/experiment";
import { hourly, snapshot } from "./shared";

const NextCursor = Schema.NullOr(Schema.Union([Schema.String, Schema.Number]));

/** Lists come as `{ [key]: [...], nextCursor }`, up to 1,000 a page. */
const list = <A>(
  client: AmplitudeClientService,
  item: Schema.Decoder<A>,
  key: string,
  params: Params = {},
) =>
  Stream.paginate(Option.none<string>(), (cursor) =>
    client
      .json(
        Schema.Struct({
          items: Schema.Array(item),
          nextCursor: NextCursor,
        }).pipe(Schema.encodeKeys({ items: key })),
        {
          api: "experiment",
          path: `/api/1/${key}`,
          params: { ...params, limit: 1000, cursor: Option.getOrUndefined(cursor) },
        },
      )
      .pipe(
        Effect.map(
          (page) =>
            [
              page.items,
              Option.map(Option.fromNullOr(page.nextCursor), (next) => Option.some(String(next))),
            ] as const,
        ),
      ),
  ).pipe(Stream.runCollect);

const VersionPageSchema = Schema.Struct({
  versions: Schema.Array(VersionResponseSchema),
  nextCursor: NextCursor,
});

export const makeExperimentResources = Effect.fnUntraced(function* (
  client: AmplitudeClientService,
) {
  // A key can see more than one project.
  const projectId = String(client.projectId);
  const project = { projectId, includeArchived: true };

  const inProject = <A extends { readonly projectId: string }>(rows: ReadonlyArray<A>) =>
    rows.filter((row) => row.projectId === projectId);

  // Saved configs from `start` (inclusive) to `end`. A project with none
  // answers `404`.
  const versionPage = (start: string, end: string, page: string | undefined) =>
    client
      .json(VersionPageSchema, {
        api: "experiment",
        path: "/api/1/versions",
        params: { start, end, limit: 1000, cursor: page },
        notFound: { versions: [], nextCursor: null },
      })
      .pipe(
        Effect.map((body) => ({
          rows: body.versions
            .filter((row) => row.flagConfig.projectId === projectId)
            .map(({ flagConfig, ...row }) => ({
              id: `${flagConfig.id}:${row.version}`,
              flag_id: flagConfig.id,
              ...row,
              config: JSON.stringify(flagConfig),
            })),
          next: body.nextCursor === null ? undefined : String(body.nextCursor),
        })),
      );

  return [
    Resource.entity({
      name: "flags",
      rowSchema: FlagSchema,
      version: "readAt",
      ...(yield* snapshot(list(client, Schema.Struct(FlagFields), "flags", project), hourly)),
    }),
    Resource.entity({
      name: "experiments",
      rowSchema: ExperimentSchema,
      version: "readAt",
      ...(yield* snapshot(
        list(client, Schema.Struct(ExperimentFields), "experiments", project),
        hourly,
      )),
    }),
    Resource.entity({
      name: "holdouts",
      rowSchema: HoldoutSchema,
      version: "readAt",
      ...(yield* snapshot(
        list(client, Schema.Struct(HoldoutFields), "holdouts").pipe(Effect.map(inProject)),
        hourly,
      )),
    }),
    Resource.entity({
      name: "mutex_groups",
      rowSchema: MutexGroupSchema,
      version: "readAt",
      ...(yield* snapshot(
        list(client, Schema.Struct(MutexGroupFields), "mutexes").pipe(Effect.map(inProject)),
        hourly,
      )),
    }),
    Resource.entity({
      name: "deployments",
      rowSchema: DeploymentSchema,
      version: "readAt",
      ...(yield* snapshot(
        list(client, Schema.Struct(DeploymentFields), "deployments").pipe(Effect.map(inProject)),
        hourly,
      )),
    }),
    Resource.entity({
      name: "flag_versions",
      rowSchema: FlagVersionSchema,
      version: "createdAt",
      check: list(client, Schema.Struct(DeploymentFields), "deployments").pipe(Effect.asVoid),
      backfill: Fetch.page({
        pageCursor: Cursor.string(),
        cutoff: Cursor.isoDateTime(),
        fetch: ({ pageCursor, cutoff }) =>
          versionPage(
            "1970-01-01T00:00:00.000Z",
            String(cutoff),
            pageCursor === undefined ? undefined : String(pageCursor),
          ).pipe(
            Effect.map(({ rows, next }) =>
              next === undefined
                ? { rows, hasMore: false }
                : { rows, nextPageCursor: next, hasMore: true },
            ),
          ),
      }),
      // Versions never change, so each window starts where the last ended.
      changes: Fetch.changes({
        cursor: Cursor.isoDateTime(),
        interval: Duration.minutes(15),
        fetch: ({ cursor }) =>
          Effect.gen(function* () {
            const end = DateTime.formatIso(yield* DateTime.now);

            const pages = yield* Stream.paginate(Option.none<string>(), (page) =>
              versionPage(String(cursor), end, Option.getOrUndefined(page)).pipe(
                Effect.map(
                  ({ rows, next }) =>
                    [rows, Option.map(Option.fromUndefinedOr(next), Option.some)] as const,
                ),
              ),
            ).pipe(Stream.runCollect);

            return { rows: pages, cursor: end };
          }),
      }),
    }),
  ];
});
