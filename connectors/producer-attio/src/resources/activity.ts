import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import type { AttioClientService } from "../client/client";

import {
  CallRecordingFields,
  CallRecordingSchema,
  CommentFields,
  CommentSchema,
  MeetingFields,
  MeetingSchema,
  NoteFields,
  NoteSchema,
  TaskFields,
  TaskSchema,
} from "../schemas/activity";
import { listEntries, records } from "./records";
import { lists, objects } from "./setup";
import { daily, often, readEach, readFirst, snapshot } from "./shared";

const NoteApiSchema = Schema.Struct({
  id: Schema.Struct({ note_id: Schema.String }),
  ...NoteFields,
});
const TaskApiSchema = Schema.Struct({
  id: Schema.Struct({ task_id: Schema.String }),
  ...TaskFields,
});
const CommentApiSchema = Schema.Struct({
  id: Schema.Struct({ comment_id: Schema.String }),
  ...CommentFields,
});
const ThreadApiSchema = Schema.Struct({
  id: Schema.Struct({ thread_id: Schema.String }),
  comments: Schema.Array(CommentApiSchema),
  has_more_comments: Schema.Boolean,
});
const MeetingApiSchema = Schema.Struct({
  id: Schema.Struct({ meeting_id: Schema.String }),
  ...MeetingFields,
});
const CallRecordingApiSchema = Schema.Struct({
  id: Schema.Struct({ meeting_id: Schema.String, call_recording_id: Schema.String }),
  ...CallRecordingFields,
});
const CallRecordingIdSchema = Schema.Struct({
  id: Schema.Struct({ call_recording_id: Schema.String }),
});

const notes = (client: AttioClientService, max?: number) =>
  client
    // List notes allows 10 a second for now.
    .list(NoteApiSchema, "/notes", { paging: { kind: "offset", size: 50 }, perSecond: 8, max })
    .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.note_id, ...row }))));

const tasks = (client: AttioClientService, max?: number) =>
  client
    .list(TaskApiSchema, "/tasks", { paging: { kind: "offset", size: 500 }, max })
    .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.task_id, ...row }))));

const meetings = (client: AttioClientService, max?: number) =>
  client
    .list(MeetingApiSchema, "/meetings", { paging: { kind: "cursor", size: 200 }, max })
    .pipe(Effect.map((rows) => rows.map(({ id, ...row }) => ({ id: id.meeting_id, ...row }))));

export const makeNotes = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "notes",
    rowSchema: NoteSchema,
    version: "readAt",
    ...(yield* snapshot(notes(client), often, notes(client, 1))),
  });
});

export const makeTasks = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "tasks",
    rowSchema: TaskSchema,
    version: "readAt",
    ...(yield* snapshot(tasks(client), often, tasks(client, 1))),
  });
});

export const makeMeetings = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "meetings",
    rowSchema: MeetingSchema,
    version: "readAt",
    ...(yield* snapshot(meetings(client), often, meetings(client, 1))),
  });
});

type ThreadParent =
  | { readonly object: string; readonly record_id: string }
  | { readonly list: string; readonly entry_id: string };

/** A thread lists its first 80 comments. The rest are read from the thread. */
const threadComments = (client: AttioClientService, parent: ThreadParent) =>
  client
    .list(ThreadApiSchema, "/threads", { params: parent, paging: { kind: "offset", size: 50 } })
    .pipe(
      Effect.flatMap((threads) =>
        Effect.forEach(threads, (thread) =>
          thread.has_more_comments
            ? client.list(CommentApiSchema, `/threads/${thread.id.thread_id}`, {
                paging: { kind: "cursor", size: 250 },
                itemsIn: "data.comments",
              })
            : Effect.succeed(thread.comments),
        ),
      ),
      Effect.map((all) => all.flat().map(({ id, ...row }) => ({ id: id.comment_id, ...row }))),
    );

// Threads can only be listed per record or per list entry, and a record's
// threads leave out those on its entries. So both are read.
const recordParents = (client: AttioClientService) =>
  readEach(objects(client), (object) =>
    records(client, object.id).pipe(
      Effect.map((rows) =>
        rows.map(({ id }): ThreadParent => ({ object: object.id, record_id: id })),
      ),
    ),
  );

const entryParents = (client: AttioClientService) =>
  readEach(lists(client), (list) =>
    listEntries(client, list.id).pipe(
      Effect.map((rows) => rows.map(({ id }): ThreadParent => ({ list: list.id, entry_id: id }))),
    ),
  );

export const makeComments = Effect.fnUntraced(function* (client: AttioClientService) {
  const parents = Effect.all([recordParents(client), entryParents(client)]).pipe(
    Effect.map(([records, entries]) => [...records, ...entries]),
  );
  return Resource.entity({
    name: "comments",
    rowSchema: CommentSchema,
    version: "readAt",
    // One call per record and entry, so once a day.
    ...(yield* snapshot(
      readEach(parents, (parent) => threadComments(client, parent)),
      daily,
      readFirst(records(client, "people", 1), ({ id }) =>
        threadComments(client, { object: "people", record_id: id }),
      ),
    )),
  });
});

/** The list has no transcript, so each recording is read again. */
const callRecordings = (client: AttioClientService, meetingId: string) =>
  client
    .list(CallRecordingIdSchema, `/meetings/${meetingId}/call_recordings`, {
      paging: { kind: "cursor", size: 200 },
    })
    .pipe(
      Effect.flatMap((recordings) =>
        Effect.forEach(recordings, ({ id }) =>
          client.one(
            CallRecordingApiSchema,
            `/meetings/${meetingId}/call_recordings/${id.call_recording_id}`,
          ),
        ),
      ),
      Effect.map((rows) =>
        rows.map(({ id, ...row }) => ({
          id: id.call_recording_id,
          meeting_id: id.meeting_id,
          ...row,
        })),
      ),
    );

export const makeCallRecordings = Effect.fnUntraced(function* (client: AttioClientService) {
  return Resource.entity({
    name: "call_recordings",
    rowSchema: CallRecordingSchema,
    version: "readAt",
    // One call per meeting, so once a day.
    ...(yield* snapshot(
      readEach(meetings(client), ({ id }) => callRecordings(client, id)),
      daily,
      readFirst(meetings(client, 1), ({ id }) => callRecordings(client, id)),
    )),
  });
});
