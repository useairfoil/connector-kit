import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { actor, ActorSchema, createdAt, field, id, readAt, Timestamp } from "./shared";

export const NoteFields = {
  parent_object: field(Schema.String, "Slug of the parent record's object."),
  parent_record_id: id("Record the note is on."),
  title: field(Schema.String, "Title."),
  meeting_id: field(Schema.NullOr(Schema.String), "Meeting the note is for."),
  content_plaintext: field(Schema.String, "Content as plain text."),
  content_markdown: field(Schema.String, "Content as Markdown."),
  tags: field(
    Schema.Array(
      Schema.Struct({
        type: field(Schema.String, "`workspace-member` or `record`."),
        workspace_member_id: field(Schema.optional(Schema.String), "Tagged member."),
        object: field(Schema.optional(Schema.String), "Object of the tagged record."),
        record_id: field(Schema.optional(Schema.String), "Tagged record."),
      }),
    ),
    "Members and records mentioned in the note.",
  ),
  created_by_actor: actor("Who created the note."),
  created_at: createdAt("note"),
};

export const NoteSchema = Schema.Struct({
  id: id("Attio note ID."),
  ...NoteFields,
  readAt,
})
  .annotate({ description: "Notes on records." })
  .pipe(Iceberg.identifier("id"));

export const TaskFields = {
  content_plaintext: field(Schema.String, "Task text."),
  deadline_at: field(Schema.NullOr(Timestamp), "When the task is due."),
  is_completed: field(Schema.Boolean, "Whether it is done."),
  completed_at: field(Schema.NullOr(Timestamp), "When it was done."),
  linked_records: field(
    Schema.Array(
      Schema.Struct({
        target_object_id: id("Object of the linked record."),
        target_record_id: id("Linked record."),
      }),
    ),
    "Records the task is about.",
  ),
  assignees: field(
    Schema.Array(
      Schema.Struct({
        referenced_actor_type: field(Schema.String, "Kind of assignee."),
        referenced_actor_id: id("Assignee ID, a workspace member."),
      }),
    ),
    "Who the task is for.",
  ),
  created_by_actor: actor("Who created the task."),
  created_at: createdAt("task"),
};

export const TaskSchema = Schema.Struct({
  id: id("Attio task ID."),
  ...TaskFields,
  readAt,
})
  .annotate({ description: "Tasks." })
  .pipe(Iceberg.identifier("id"));

export const CommentFields = {
  thread_id: id("Thread the comment is in."),
  content_plaintext: field(Schema.String, "Comment text."),
  entry: field(
    Schema.NullOr(Schema.Struct({ entry_id: id("List entry ID."), list_id: id("List ID.") })),
    "List entry the comment is on, or null for a comment on a record.",
  ),
  record: field(
    Schema.Struct({ record_id: id("Record ID."), object_id: id("Object ID.") }),
    "Record the comment is on, or the entry's parent record.",
  ),
  resolved_at: field(Schema.NullOr(Timestamp), "When the thread was resolved."),
  resolved_by: field(Schema.NullOr(ActorSchema), "Who resolved the thread."),
  author: actor("Who wrote the comment."),
  created_at: createdAt("comment"),
};

export const CommentSchema = Schema.Struct({
  id: id("Attio comment ID."),
  ...CommentFields,
  readAt,
})
  .annotate({ description: "Comments on records and list entries." })
  .pipe(Iceberg.identifier("id"));

const MeetingTime = Schema.Struct({
  datetime: field(Schema.optional(Schema.String), "Date and time, with the meeting's offset."),
  timezone: field(Schema.optional(Schema.NullOr(Schema.String)), "IANA time zone, if known."),
  date: field(Schema.optional(Schema.String), "Day, for all-day meetings."),
});

export const MeetingFields = {
  title: field(Schema.String, "Title."),
  description: field(Schema.String, "Description."),
  is_all_day: field(Schema.Boolean, "Whether it lasts all day."),
  start: field(MeetingTime, "When it starts."),
  end: field(MeetingTime, "When it ends."),
  participants: field(
    Schema.Array(
      Schema.Struct({
        status: field(Schema.String, "`accepted`, `tentative`, `declined` or `pending`."),
        is_organizer: field(Schema.Boolean, "Whether they organize it."),
        email_address: field(Schema.NullOr(Schema.String), "Email address."),
        name: field(Schema.NullOr(Schema.String), "Name."),
      }),
    ),
    "People invited.",
  ),
  linked_records: field(
    Schema.Array(
      Schema.Struct({
        object_slug: field(Schema.String, "Slug of the record's object."),
        object_id: id("Object ID."),
        record_id: id("Record ID."),
      }),
    ),
    "Records the meeting is about.",
  ),
  created_by_actor: actor("Who created the meeting."),
  created_at: createdAt("meeting"),
};

export const MeetingSchema = Schema.Struct({
  id: id("Attio meeting ID."),
  ...MeetingFields,
  readAt,
})
  .annotate({ description: "Meetings from synced calendars and the Attio call recorder." })
  .pipe(Iceberg.identifier("id"));

export const CallRecordingFields = {
  status: field(Schema.String, "`processing`, `completed` or `failed`."),
  web_url: field(Schema.String, "Link to the recording in Attio."),
  video_url: field(Schema.NullOr(Schema.String), "Link to the video."),
  transcript: field(
    Schema.NullOr(
      Schema.Struct({
        segments: field(
          Schema.Array(
            Schema.Struct({
              speech: field(Schema.String, "What was said."),
              start_time: field(Schema.Finite, "Start, in seconds from the recording start."),
              end_time: field(Schema.Finite, "End, in seconds from the recording start."),
              speaker: field(Schema.Struct({ name: field(Schema.String, "Name.") }), "Speaker."),
            }),
          ),
          "Parts of the transcript, by speaker.",
        ),
        raw_transcript: field(Schema.String, "The whole transcript as text."),
      }),
    ),
    "Transcript, once the recording is processed.",
  ),
  created_by_actor: actor("Who created the recording."),
  created_at: createdAt("recording"),
};

export const CallRecordingSchema = Schema.Struct({
  id: id("Attio call recording ID."),
  meeting_id: id("Meeting it was recorded in."),
  ...CallRecordingFields,
  readAt,
})
  .annotate({ description: "Call recordings of meetings, with transcripts." })
  .pipe(Iceberg.identifier("id"));
