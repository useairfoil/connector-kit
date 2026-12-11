import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema, SchemaTransformation } from "effect";

import { deletedOnly, field, Id, Json, Optional, RefIds, StringMap, Time } from "./shared";

const Author = Schema.Struct({
  type: Optional(Schema.String),
  id: Optional(Id),
  name: Optional(Schema.String),
  email: Optional(Schema.String),
});

const Reference = Schema.Struct({ type: Optional(Schema.String), id: Optional(Id) });

export const ConversationFields = {
  id: field(Schema.String, "Conversation ID."),
  title: field(Optional(Schema.String), "Title."),
  created_at: field(Time, "Created."),
  updated_at: field(Time, "Last changed."),
  waiting_since: field(Optional(Time), "Since when the contact has waited for a reply."),
  snoozed_until: field(Optional(Time), "Snoozed until."),
  open: field(Optional(Schema.Boolean), "Whether it is open."),
  state: field(Optional(Schema.String), "`open`, `closed` or `snoozed`."),
  read: field(Optional(Schema.Boolean), "Whether a teammate read the last part."),
  priority: field(Optional(Schema.String), "`priority` or `not_priority`, or a level."),
  admin_assignee_id: field(Optional(Id), "Admin in `admins` it is assigned to."),
  team_assignee_id: field(Optional(Id), "Team in `teams` it is assigned to."),
  company: field(
    Optional(Schema.Struct({ id: Schema.String, name: Optional(Schema.String) })),
    "Company in `companies` it belongs to.",
  ),
  tag_ids: field(Optional(RefIds("tags")), "Tags in `tags`."),
  contact_ids: field(Optional(RefIds("contacts")), "Contacts in `contacts` in it."),
  teammate_ids: field(Optional(RefIds("admins")), "Admins in `admins` who took part."),
  source: field(
    Optional(
      Schema.Struct({
        type: Optional(Schema.String),
        id: Optional(Id),
        delivered_as: Optional(Schema.String),
        subject: Optional(Schema.String),
        body: Optional(Schema.String),
        author: Optional(Author),
        url: Optional(Schema.String),
        redacted: Optional(Schema.Boolean),
        attachments: Optional(Json),
      }),
    ),
    "The message that started it: type, subject, body (HTML), author, URL and attachments (JSON).",
  ),
  conversation_rating: field(
    Optional(
      Schema.Struct({
        rating: Optional(Schema.Int),
        remark: Optional(Schema.String),
        created_at: Optional(Time),
        updated_at: Optional(Time),
        contact: Optional(Reference),
        teammate: Optional(Reference),
      }),
    ),
    "The contact's rating.",
  ),
  first_contact_reply: field(
    Optional(
      Schema.Struct({
        created_at: Optional(Time),
        type: Optional(Schema.String),
        url: Optional(Schema.String),
      }),
    ),
    "The contact's first reply.",
  ),
  sla_applied: field(
    Optional(
      Schema.Struct({ sla_name: Optional(Schema.String), sla_status: Optional(Schema.String) }),
    ),
    "SLA and its status.",
  ),
  statistics: field(
    Optional(
      Schema.Struct({
        time_to_assignment: Optional(Schema.Finite),
        time_to_admin_reply: Optional(Schema.Finite),
        time_to_first_close: Optional(Schema.Finite),
        time_to_last_close: Optional(Schema.Finite),
        median_time_to_reply: Optional(Schema.Finite),
        first_contact_reply_at: Optional(Time),
        first_assignment_at: Optional(Time),
        first_admin_reply_at: Optional(Time),
        first_close_at: Optional(Time),
        last_assignment_at: Optional(Time),
        last_assignment_admin_reply_at: Optional(Time),
        last_contact_reply_at: Optional(Time),
        last_admin_reply_at: Optional(Time),
        last_close_at: Optional(Time),
        last_closed_by_id: Optional(Id),
        count_reopens: Optional(Schema.Int),
        count_assignments: Optional(Schema.Int),
        count_conversation_parts: Optional(Schema.Int),
        handling_time: Optional(Schema.Finite),
        adjusted_handling_time: Optional(Schema.Finite),
        assigned_team_first_response_time: Optional(Json),
        assigned_team_first_response_time_in_office_hours: Optional(Json),
      }),
    ),
    "Times (seconds) and counts. Team response times are JSON.",
  ),
  custom_attributes: field(
    Optional(StringMap),
    "Conversation attributes by name. Values that aren't text are JSON. Types are in `conversation_attributes`.",
  ),
  ai_agent_participated: field(Optional(Schema.Boolean), "Whether Fin took part."),
  ai_agent: field(
    Optional(
      Schema.Struct({
        source_type: Optional(Schema.String),
        source_title: Optional(Schema.String),
        last_answer_type: Optional(Schema.String),
        resolution_state: Optional(Schema.String),
        rating: Optional(Schema.Int),
        rating_remark: Optional(Schema.String),
        created_at: Optional(Time),
        updated_at: Optional(Time),
        content_sources: Optional(Json),
      }),
    ),
    "What Fin did. `content_sources` is JSON.",
  ),
  sales_agent_participated: field(Optional(Schema.Boolean), "Whether the sales agent took part."),
  sales_agent: field(Optional(Json), "What the sales agent did, as JSON."),
  channel: field(
    Optional(Schema.Struct({ initial: Optional(Schema.String), current: Optional(Schema.String) })),
    "Channel it started on, and now.",
  ),
  linked_objects: field(Optional(Json), "Linked tickets and conversations, as JSON."),
  external_references: field(Optional(Json), "References in other systems, as JSON."),
  monitor_evaluations: field(Optional(Json), "Quality monitor results, as JSON."),
  scorecards: field(Optional(Json), "Quality scorecards, as JSON."),
};

export const ConversationApi = Schema.Struct(ConversationFields).pipe(
  Schema.encodeKeys({ tag_ids: "tags", contact_ids: "contacts", teammate_ids: "teammates" }),
);

export const ConversationSchema = Schema.Struct({ ...ConversationFields, _af_deleted: deletedOnly })
  .annotate({ description: "Conversations with contacts." })
  .pipe(Iceberg.identifier("id"));

export const PartFields = {
  id: field(Schema.String, "Part ID."),
  part_type: field(Schema.String, "Part type, such as `comment`, `note`, `assignment` or `close`."),
  body: field(Optional(Schema.String), "Text, as HTML."),
  created_at: field(Time, "Created."),
  updated_at: field(Time, "Last changed."),
  notified_at: field(Optional(Time), "When the recipient was notified."),
  user_ip: field(Optional(Schema.String), "IP address of the contact who wrote it."),
  assigned_to: field(Optional(Reference), "Who it assigned the conversation to."),
  admin_assignee_id: field(Optional(Id), "Admin in `admins` assigned after it."),
  team_assignee_id: field(Optional(Id), "Team in `teams` assigned after it."),
  author: field(
    Optional(
      Schema.Struct({
        ...Author.fields,
        from_ai_agent: Optional(Schema.Boolean),
        is_ai_answer: Optional(Schema.Boolean),
      }),
    ),
    "Who wrote it: admin, user, lead, bot or team.",
  ),
  attachments: field(Optional(Json), "Attachments, as JSON."),
  external_id: field(Optional(Schema.String), "ID in an outside system."),
  redacted: field(Optional(Schema.Boolean), "Whether its text was removed."),
  state: field(Optional(Schema.String), "Conversation state after it."),
  tags: field(
    Optional(Schema.Array(Schema.Struct({ id: Id, name: Optional(Schema.String) }))),
    "Tags on the part.",
  ),
  receipts: field(Optional(Json), "Delivery and read state per recipient, as JSON."),
  email_message_metadata: field(Optional(Json), "Email subject and headers, as JSON."),
  metadata: field(Optional(Json), "Quick reply options, as JSON."),
  event_details: field(Optional(Json), "Details of an event part, as JSON."),
  app_package_code: field(Optional(Schema.String), "App that made it."),
  translations: field(Optional(Json), "Original text of a translated part, as JSON."),
};

export const PartApi = Schema.Struct(PartFields);

export const ConversationPartSchema = Schema.Struct({
  ...PartFields,
  conversation_id: field(Schema.String, "Conversation in `conversations`."),
})
  .annotate({
    description:
      "Messages, notes and actions in conversations. Parts of a deleted conversation stay; check `conversations._af_deleted`.",
  })
  .pipe(Iceberg.identifier("id"));

export const SideConversationPartSchema = Schema.Struct({
  ...PartFields,
  conversation_id: field(Schema.String, "Conversation in `conversations` it hangs off."),
  side_conversation_id: field(Schema.String, "Side conversation ID."),
})
  .annotate({ description: "Messages in side conversations, which teammates start with others." })
  .pipe(Iceberg.identifier("id"));

const conversationKey = field(Schema.String, "Conversation ID and position in its list.");
const conversationId = field(Schema.String, "Conversation in `conversations`.");

export const HandlingEventApi = Schema.Struct({
  teammate: field(
    Schema.Struct({ type: Schema.String, id: Id, name: Optional(Schema.String) }),
    "Teammate: admin, team or bot.",
  ),
  type: field(Schema.String, "`paused` or `resumed`."),
  timestamp: field(Time, "When it happened."),
  reason: field(Optional(Schema.String), "Why."),
});

export const HandlingEventSchema = Schema.Struct({
  key: conversationKey,
  conversation_id: conversationId,
  ...HandlingEventApi.fields,
})
  .annotate({ description: "When teammates paused and resumed handling a conversation." })
  .pipe(Iceberg.identifier("key"));

export const TeamSegmentApi = Schema.Struct({
  team: field(Optional(Schema.Struct({ id: Id, name: Optional(Schema.String) })), "Team."),
  started_at: field(Time, "Team took it."),
  ended_at: field(Optional(Time), "Team gave it up."),
  start_reason: field(Optional(Schema.String), "Why it started."),
  end_reason: field(Optional(Schema.String), "Why it ended."),
});

export const TeamSegmentSchema = Schema.Struct({
  key: conversationKey,
  conversation_id: conversationId,
  ...TeamSegmentApi.fields,
  readAt: field(
    Schema.Date,
    "Time the connector read the conversation's segments. A segment with an older `readAt` than the newest for its conversation is gone.",
  ),
})
  .annotate({ description: "Which team handled a conversation, and when." })
  .pipe(Iceberg.identifier("key"));

export const HitlEventApi = Schema.Struct({
  hitl_cycle_id: field(Schema.String, "Review cycle ID."),
  event_type: field(Schema.String, "Event, such as `fin_draft_proposed`."),
  conversation_part_id: field(Optional(Schema.String), "Part in `conversation_parts`."),
  rule_id: field(Optional(Schema.String), "Rule that asked for review."),
  rule_name: field(Optional(Schema.String), "Rule name."),
  created_at: field(Time, "When it happened."),
  data: field(Optional(Json), "Drafts, teammate input and outcome, as JSON."),
});

export const HitlEventSchema = Schema.Struct({
  key: conversationKey,
  conversation_id: conversationId,
  ...HitlEventApi.fields,
})
  .annotate({ description: "Fin asking a teammate to review its reply before sending." })
  .pipe(Iceberg.identifier("key"));

const CallFields = {
  id: field(Schema.String, "Call ID."),
  conversation_id: field(Optional(Schema.String), "Conversation in `conversations`."),
  admin_id: field(Optional(Schema.String), "Admin in `admins` on the call."),
  contact_id: field(Optional(Schema.String), "Contact in `contacts` on the call."),
  state: field(Optional(Schema.String), "State."),
  call_type: field(Optional(Schema.String), "Type, such as `phone` or `messenger`."),
  direction: field(Optional(Schema.String), "`inbound` or `outbound`."),
  ended_reason: field(Optional(Schema.String), "Why it ended."),
  phone: field(Optional(Schema.String), "Phone number."),
  initiated_at: field(Optional(Time), "Started."),
  answered_at: field(Optional(Time), "Answered."),
  ended_at: field(Optional(Time), "Ended."),
  created_at: field(Time, "Created."),
  updated_at: field(Time, "Last changed."),
  duration: field(Optional(Schema.Finite), "Length in seconds."),
  talk_time: field(Optional(Schema.Finite), "Talk time in seconds."),
  queue_time: field(Optional(Schema.Finite), "Time in the queue in seconds."),
  hold_time: field(Optional(Schema.Finite), "Time on hold in seconds."),
  recording_url: field(Optional(Schema.String), "Recording URL."),
  transcription_url: field(Optional(Schema.String), "Transcript URL."),
  fin_recording_url: field(Optional(Schema.String), "Fin's recording URL."),
  fin_transcription_url: field(Optional(Schema.String), "Fin's transcript URL."),
};

/** Transcript times come as numbers or numeric text, such as `"0.0"`. */
const Seconds = Schema.Union([Schema.Number, Schema.String]).pipe(
  Schema.decodeTo(
    Schema.Finite,
    SchemaTransformation.transform<number, number | string>({ decode: Number, encode: (n) => n }),
  ),
);

export const TranscriptTurnApi = Schema.Struct({
  start_time: field(Optional(Seconds), "Start, in seconds from the call start."),
  end_time: field(Optional(Seconds), "End, in seconds from the call start."),
  speaker_type: field(Optional(Schema.String), "`admin`, `user` or `fin`."),
  speaker_id: field(Optional(Schema.String), "Speaker ID."),
  speaker_name: field(Optional(Schema.String), "Speaker name."),
  speaker_label: field(Optional(Schema.String), "Speaker label."),
  content: field(Optional(Schema.String), "What was said."),
  article_sources: field(Optional(Json), "Articles Fin used, as JSON."),
  triggered_guidance: field(Optional(Json), "Guidance that fired, as JSON."),
});

export const CallApi = Schema.Struct({
  ...CallFields,
  transcript: Optional(Schema.Array(TranscriptTurnApi)),
});

export const CallSchema = Schema.Struct(CallFields)
  .annotate({ description: "Phone and Messenger calls." })
  .pipe(Iceberg.identifier("id"));

export const TranscriptTurnSchema = Schema.Struct({
  key: field(Schema.String, "Call ID and position in the transcript."),
  call_id: field(Schema.String, "Call in `calls`."),
  ...TranscriptTurnApi.fields,
  call_updated_at: field(Time, "The call's `updated_at` when read."),
})
  .annotate({ description: "What was said on calls, turn by turn." })
  .pipe(Iceberg.identifier("key"));

export const DeletedConversationApi = Schema.Struct({ id: Schema.String, deleted_at: Time });
