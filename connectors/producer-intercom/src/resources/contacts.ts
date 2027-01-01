import { Cursor, Fetch, Resource } from "@useairfoil/connector-kit";
import { DateTime, Duration, Effect, Option, Ref, Schema } from "effect";

import { type IntercomClientService, pageSize } from "../client/client";
import {
  ContactActivitySchema,
  ContactApi,
  ContactListsApi,
  ContactNoteSchema,
  ContactSchema,
  ContactSegmentSchema,
  DataEventApi,
  DataEventSchema,
  DeletedContactApi,
  NoteApi,
} from "../schemas/contacts";
import { Id, WebhookTargetSchema } from "../schemas/shared";
import {
  changedSince,
  changesInterval,
  concurrency,
  daily,
  perParentSnapshot,
  type Search,
  searchAll,
  searchPages,
  unixSeconds,
} from "./shared";

const ContactRef = Schema.Struct({ id: Schema.String });
const ContactItem = Schema.Struct({ ...ContactApi.fields, ...ContactListsApi.fields });
type ContactItem = typeof ContactItem.Type;

export const contactSearch: Search<ContactItem> = {
  path: "/contacts/search",
  key: "data",
  item: ContactItem,
};

const RefItem = Schema.Struct({ id: Id });

/** A contact row. Its tag and company lists are short, so read the rest when cut. */
const contactRow = (client: IntercomClientService, item: ContactItem) =>
  Effect.gen(function* () {
    const {
      tags,
      companies,
      opted_in_subscription_types,
      opted_out_subscription_types,
      ...contact
    } = item;
    const full = (list: typeof tags, path: string) =>
      Effect.map(
        list?.has_more === true
          ? client
              .listIfFound(RefItem, `/contacts/${item.id}/${path}`, "data", { per_page: 60 })
              .pipe(Effect.map(Option.getOrElse(() => [])))
          : Effect.succeed(list?.data ?? []),
        (refs) => refs.map(({ id }) => id),
      );
    return {
      ...contact,
      tag_ids: yield* full(tags, "tags"),
      company_ids: yield* full(companies, "companies"),
      opted_in_subscription_type_ids: opted_in_subscription_types ?? [],
      opted_out_subscription_type_ids: opted_out_subscription_types ?? [],
      _af_deleted: false,
    };
  });

const contactRows = (client: IntercomClientService, items: ReadonlyArray<ContactItem>) =>
  Effect.forEach(items, (item) => contactRow(client, item), { concurrency });

const readContact = (client: IntercomClientService, id: string) =>
  client.find(ContactItem, `/contacts/${id}`).pipe(
    Effect.flatMap(
      Option.match({
        onNone: () => Effect.succeed([]),
        onSome: (item) => Effect.map(contactRow(client, item), (row) => [row]),
      }),
    ),
  );

export const makeContacts = Effect.fnUntraced(function* (client: IntercomClientService) {
  // Read the deleted list once a day, and after each restart.
  const deletesReadAt = yield* Ref.make(Option.none<Date>());
  const readDeletes = Effect.gen(function* () {
    const now = yield* DateTime.nowAsDate;
    const last = yield* Ref.get(deletesReadAt);
    if (Option.isSome(last) && now.getTime() - last.value.getTime() < Duration.toMillis(daily)) {
      return [];
    }
    const contacts = yield* client.list(DeletedContactApi, "/contacts/deleted", "data");
    yield* Ref.set(deletesReadAt, Option.some(now));
    return contacts.map(({ id, updated_at }) => ({ id, updated_at, _af_deleted: true as const }));
  });

  return Resource.entity({
    name: "contacts",
    rowSchema: ContactSchema,
    version: "updated_at",
    check: client
      .search(ContactItem, contactSearch.path, {
        key: contactSearch.key,
        query: { field: "updated_at", operator: ">", value: 0 },
        sortBy: "updated_at",
      })
      .pipe(Effect.asVoid),
    backfill: searchPages(client, contactSearch, (items) => contactRows(client, items)),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const changed = yield* changedSince(client, contactSearch, cursor);
          const rows = yield* contactRows(client, changed.items);
          return { rows: [...rows, ...(yield* readDeletes)], cursor: changed.cursor };
        }),
    }),
    webhook: {
      schema: WebhookTargetSchema,
      handler: ({ payload }) =>
        payload.deleted
          ? Effect.succeed([
              { id: payload.id, updated_at: payload.time, _af_deleted: true as const },
            ])
          : readContact(client, payload.id),
    },
  });
});

/** A new note doesn't change the contact's `updated_at`, so changes read every contact's notes daily. */
export const makeContactNotes = (client: IntercomClientService) => {
  const notesOf = (contactId: string) =>
    Effect.all([
      client
        .listIfFound(NoteApi, `/contacts/${contactId}/notes`, "data", { per_page: 60 })
        .pipe(Effect.map(Option.getOrElse(() => []))),
      DateTime.nowAsDate,
    ]).pipe(
      Effect.map(([notes, readAt]) =>
        notes.map(({ author, ...note }) => ({
          ...note,
          contact_id: contactId,
          author_id: author?.id,
          readAt,
        })),
      ),
    );
  const notesOfAll = (items: ReadonlyArray<{ readonly id: string }>) =>
    Effect.forEach(items, (item) => notesOf(item.id), { concurrency }).pipe(
      Effect.map((lists) => lists.flat()),
    );

  return Resource.entity({
    name: "contact_notes",
    rowSchema: ContactNoteSchema,
    version: "readAt",
    check: client
      .search(ContactItem, contactSearch.path, {
        key: contactSearch.key,
        query: { field: "updated_at", operator: ">", value: 0 },
        sortBy: "updated_at",
      })
      .pipe(
        Effect.flatMap(({ items: [first] }) =>
          first === undefined ? Effect.void : Effect.asVoid(notesOf(first.id)),
        ),
      ),
    backfill: searchPages(client, contactSearch, notesOfAll),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: daily,
      fetch: () =>
        Effect.all([
          searchAll(
            client,
            { path: contactSearch.path, key: contactSearch.key, item: ContactRef },
            { field: "updated_at", operator: ">", value: 0 },
          ).pipe(Effect.flatMap(notesOfAll)),
          DateTime.nowAsDate,
        ]).pipe(Effect.map(([rows, cursor]) => ({ rows, cursor }))),
    }),
  });
};

const SegmentItem = Schema.Struct({ id: Schema.String, person_type: Schema.String });
export const makeContactSegments = Effect.fnUntraced(function* (client: IntercomClientService) {
  return Resource.entity({
    name: "contact_segments",
    rowSchema: ContactSegmentSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(client.list(SegmentItem, "/segments", "segments"), (segment) =>
      searchAll(
        client,
        { path: "/contacts/search", key: "data", item: ContactRef },
        { field: "segment_id", operator: "=", value: segment.id },
      ).pipe(
        Effect.map((contacts) =>
          contacts.map((contact) => ({
            key: `${segment.id}:${contact.id}`,
            segment_id: segment.id,
            contact_id: contact.id,
          })),
        ),
      ),
    )),
  });
});

const ActivityItem = Schema.Struct(ContactActivitySchema.fields);

// Where to read on: the page's `starting_after`, and the last activity sent
// from it. The first cursor is a date, the backfill cutoff, so read from the start.
const ActivityCursor = Schema.fromJsonString(
  Schema.Struct({
    startingAfter: Schema.optional(Schema.String),
    lastId: Schema.optional(Schema.String),
  }),
);

/** Contact activities come oldest first, and only page forward. */
export const makeContactActivities = (client: IntercomClientService) => {
  const PageSchema = Schema.Struct({
    data: Schema.Array(ActivityItem),
    pages: Schema.optional(
      Schema.NullOr(
        Schema.Struct({
          next: Schema.optional(
            Schema.NullOr(Schema.Struct({ starting_after: Schema.optional(Schema.String) })),
          ),
        }),
      ),
    ),
  });
  const read = (startingAfter: string | undefined) =>
    client.get(PageSchema, "/contacts/activities", {
      per_page: pageSize,
      ...(startingAfter === undefined ? {} : { starting_after: startingAfter }),
    });

  return Resource.entity({
    name: "contact_activities",
    rowSchema: ContactActivitySchema,
    version: "created_at",
    check: read(undefined).pipe(Effect.asVoid),
    changes: Fetch.changes({
      cursor: Cursor.string(),
      interval: changesInterval,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const { startingAfter, lastId } = Option.getOrElse(
            Schema.decodeUnknownOption(ActivityCursor)(String(cursor)),
            () => ({ startingAfter: undefined, lastId: undefined }),
          );
          const page = yield* read(startingAfter);
          const next = page.pages?.next?.starting_after;
          // At the end, read this page again next time, and skip what was sent.
          const sent = page.data.findIndex(({ id }) => id === lastId);
          return {
            rows: page.data.slice(sent + 1),
            cursor: Schema.encodeSync(ActivityCursor)(
              next === undefined
                ? { startingAfter, lastId: page.data.at(-1)?.id ?? lastId }
                : { startingAfter: next },
            ),
            hasMore: next !== undefined,
          };
        }),
    }),
  });
};

const EventItem = Schema.Struct({ id: Schema.String, ...DataEventApi.fields });

/**
 * Events can only be listed per contact, for 90 days, and a new event doesn't
 * change the contact. The `event.created` webhook brings new ones. Once a day
 * we also read contacts seen since the last read, in case a webhook was lost.
 */
export const makeDataEvents = (client: IntercomClientService) => {
  const eventsOf = (contactId: string, since?: Date) =>
    client
      .listIfFound(EventItem, "/events", "events", {
        type: "user",
        intercom_user_id: contactId,
        ...(since === undefined ? {} : { since: since.getTime() }),
      })
      .pipe(
        Effect.map(Option.getOrElse(() => [])),
        Effect.map((events) => events.map((event) => ({ ...event, contact_id: contactId }))),
      );
  const eventsOfAll = (items: ReadonlyArray<{ readonly id: string }>, since?: Date) =>
    Effect.forEach(items, (item) => eventsOf(item.id, since), { concurrency }).pipe(
      Effect.map((lists) => lists.flat()),
    );

  return Resource.entity({
    name: "data_events",
    rowSchema: DataEventSchema,
    version: "created_at",
    check: client
      .search(ContactRef, contactSearch.path, {
        key: contactSearch.key,
        query: { field: "updated_at", operator: ">", value: 0 },
        sortBy: "updated_at",
      })
      .pipe(
        Effect.flatMap(({ items: [first] }) =>
          first === undefined ? Effect.void : Effect.asVoid(eventsOf(first.id)),
        ),
      ),
    backfill: searchPages(
      client,
      { path: contactSearch.path, key: contactSearch.key, item: ContactRef },
      (items) => eventsOfAll(items),
    ),
    changes: Fetch.changes({
      cursor: Cursor.isoDateTime(),
      interval: daily,
      fetch: ({ cursor }) =>
        Effect.gen(function* () {
          const since = DateTime.toDate(
            DateTime.subtract(DateTime.makeUnsafe(String(cursor)), { days: 1 }),
          );
          const now = yield* DateTime.nowAsDate;
          const seen = yield* searchAll(
            client,
            { path: contactSearch.path, key: contactSearch.key, item: ContactRef },
            { field: "last_seen_at", operator: ">", value: unixSeconds(since) },
          );
          return { rows: yield* eventsOfAll(seen, since), cursor: now.toISOString() };
        }),
    }),
    webhook: {
      schema: DataEventSchema,
      handler: ({ payload }) => Effect.succeed([payload]),
    },
  });
};
