import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Effect, Schema } from "effect";

import type { Params } from "../client/client";

import {
  AttributeFields,
  AttributeOptionSchema,
  AttributeSchema,
  RoutingFormFields,
  RoutingFormResponseFields,
  RoutingFormResponseSchema,
  RoutingFormSchema,
} from "../schemas/routing";
import { changesInterval, changesOverlap, type ResourceContext, snapshot } from "./shared";

const AttributeApiSchema = Schema.Struct(AttributeFields);
const RoutingFormApiSchema = Schema.Struct(RoutingFormFields);
const RoutingFormResponseApiSchema = Schema.Struct(RoutingFormResponseFields);

const offset = { kind: "offset", size: 250 } as const;
const responsePageSize = 100;

export const makeAttributes = Effect.fnUntraced(function* ({ client, orgPath }: ResourceContext) {
  const read = Effect.gen(function* () {
    const attributes = yield* client.list(AttributeApiSchema, yield* orgPath("/attributes"), {
      paging: offset,
    });
    return yield* Effect.forEach(attributes, (attribute) =>
      orgPath(`/attributes/${attribute.id}/options`).pipe(
        Effect.flatMap((path) => client.list(AttributeOptionSchema, path)),
        Effect.map((options) => ({ ...attribute, options })),
      ),
    );
  });
  return Resource.entity({
    name: "attributes",
    rowSchema: AttributeSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

// Oldest first, so backfill can keep its place in the list across pages.
const listForms = ({ client, orgPath }: ResourceContext) =>
  orgPath("/routing-forms").pipe(
    Effect.flatMap((path) =>
      client.list(RoutingFormApiSchema, path, {
        params: { sortCreatedAt: "asc" },
        paging: offset,
      }),
    ),
  );

export const makeRoutingForms = Effect.fnUntraced(function* (context: ResourceContext) {
  return Resource.entity({
    name: "routing_forms",
    rowSchema: RoutingFormSchema,
    version: "readAt",
    ...(yield* snapshot(listForms(context))),
  });
});

/**
 * Responses are listed per form. The version is the read time, since the API
 * filters on update time but doesn't return it.
 */
export const makeRoutingFormResponses = (context: ResourceContext) => {
  const { client, orgPath } = context;
  const responses = (formId: string, params: Params) =>
    orgPath(`/routing-forms/${formId}/responses`).pipe(
      Effect.flatMap((path) =>
        client.list(RoutingFormResponseApiSchema, path, {
          params,
          paging: { kind: "offset", size: responsePageSize },
        }),
      ),
    );

  return Resource.entity({
    name: "routing_form_responses",
    rowSchema: RoutingFormResponseSchema,
    version: "readAt",
    check: listForms(context).pipe(Effect.asVoid),
    // One page is all responses of one form. The page cursor is the form's index.
    backfill: Fetch.page({
      pageCursor: Cursor.number(),
      cutoff: Cursor.isoDateTime(),
      fetch: ({ pageCursor, cutoff }) =>
        Effect.gen(function* () {
          const form = typeof pageCursor === "number" ? pageCursor : 0;
          const forms = yield* listForms(context);
          const current = forms[form];
          if (current === undefined) return { rows: [], hasMore: false };
          const readAt = yield* DateTime.nowAsDate;
          const rows = yield* responses(current.id, {
            beforeCreatedAt: String(cutoff),
          });
          const hasMore = form + 1 < forms.length;
          return {
            rows: rows.map((row) => ({ ...row, readAt })),
            nextPageCursor: form + 1,
            hasMore,
          };
        }),
    }),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      // The first cursor is the backfill cutoff.
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const now = yield* DateTime.now;
          const from = DateTime.subtractDuration(
            DateTime.makeUnsafe(String(cursor)),
            changesOverlap,
          );
          const params = {
            afterUpdatedAt: DateTime.formatIso(from),
            sortUpdatedAt: "asc",
          };
          const forms = yield* listForms(context);
          const lists = yield* Effect.forEach(forms, (form) => responses(form.id, params));
          const readAt = DateTime.toDateUtc(now);
          return {
            rows: lists.flat().map((row) => ({ ...row, readAt })),
            cursor: DateTime.formatIso(now),
          };
        }),
    }),
  });
};
