import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Option } from "effect";

import type { IntercomClientService } from "../client/client";

import { CompanyApi, CompanyNoteSchema, CompanySchema } from "../schemas/companies";
import { NoteApi } from "../schemas/contacts";
import { WebhookTargetSchema } from "../schemas/shared";
import {
  changedSince,
  changesInterval,
  concurrency,
  daily,
  type Search,
  searchAll,
  searchPages,
} from "./shared";

const companySearch: Search<typeof CompanyApi.Type> = {
  path: "/companies/search",
  key: "data",
  item: CompanyApi,
  updatedAt: (company) => company.updated_at,
};

const firstCompany = (client: IntercomClientService) =>
  client
    .search(CompanyApi, companySearch.path, {
      key: companySearch.key,
      query: { field: "updated_at", operator: ">", value: 0 },
      sortBy: "updated_at",
    })
    .pipe(Effect.map(({ items }) => Option.fromNullishOr(items[0])));

// A deleted company is kept, with its contacts detached. Attaching a contact
// brings it back.
const live = (companies: ReadonlyArray<typeof CompanyApi.Type>) =>
  companies.map((company) => ({ ...company, _af_deleted: false }));

export const makeCompanies = (client: IntercomClientService) =>
  Resource.entity({
    name: "companies",
    rowSchema: CompanySchema,
    version: "updated_at",
    check: Effect.asVoid(firstCompany(client)),
    backfill: searchPages(client, companySearch, (items) => Effect.succeed(live(items))),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        changedSince(client, companySearch, cursor).pipe(
          Effect.map(({ items, cursor }) => ({ rows: live(items), cursor })),
        ),
    }),
    // There is no list of deleted companies, so deletes come only from webhooks.
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) =>
        payload.deleted
          ? Effect.succeed([
              { id: payload.id, updated_at: payload.time, _af_deleted: true as const },
            ])
          : client
              .find(CompanyApi, `/companies/${payload.id}`)
              .pipe(Effect.map((company) => live(Option.toArray(company)))),
    },
  });

/** Like contact notes, changes read every company's notes daily. */
export const makeCompanyNotes = (client: IntercomClientService) => {
  const notesOf = (companyId: string) =>
    Effect.all([
      client
        .listIfFound(NoteApi, `/companies/${companyId}/notes`, "data", { per_page: 60 })
        .pipe(Effect.map(Option.getOrElse(() => []))),
      DateTime.nowAsDate,
    ]).pipe(
      Effect.map(([notes, readAt]) =>
        notes.map(({ author, ...note }) => ({
          ...note,
          company_id: companyId,
          author_id: author?.id,
          readAt,
        })),
      ),
    );
  const notesOfAll = (companies: ReadonlyArray<{ readonly id: string }>) =>
    Effect.forEach(companies, (company) => notesOf(company.id), { concurrency }).pipe(
      Effect.map((lists) => lists.flat()),
    );

  return Resource.entity({
    name: "company_notes",
    rowSchema: CompanyNoteSchema,
    version: "readAt",
    check: firstCompany(client).pipe(
      Effect.flatMap(
        Option.match({
          onNone: () => Effect.void,
          onSome: (company) => Effect.asVoid(notesOf(company.id)),
        }),
      ),
    ),
    backfill: searchPages(client, companySearch, notesOfAll),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: daily,
      fetch: () =>
        Effect.all([
          searchAll(client, companySearch, { field: "updated_at", operator: ">", value: 0 }).pipe(
            Effect.flatMap(notesOfAll),
          ),
          DateTime.nowAsDate,
        ]).pipe(Effect.map(([rows, cursor]) => ({ rows, cursor }))),
    }),
  });
};
