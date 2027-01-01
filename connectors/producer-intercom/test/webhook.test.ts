import { expect, it } from "@effect/vitest";
import { Effect, Schema } from "effect";

import { deliveries, NotificationSchema } from "../src/webhook/route";

const notification = (topic: string, item: unknown) =>
  Schema.decodeUnknownSync(NotificationSchema)({
    type: "notification_event",
    topic,
    id: "notif_1",
    app_id: "abc123",
    created_at: 1_765_324_800,
    data: { type: "notification_event_data", item },
  });

// Sample items from Intercom's webhook models page, cut down.
const samples = {
  merged: notification("contact.merged", {
    type: "contact",
    id: "6318db7dfb80c614fe1792b5",
    merged_from: { type: "contact", id: "6318db7dfb80c614fe1792aa" },
  }),
  tagged: notification("contact.user.tag.created", {
    type: "contact_tag",
    created_at: 1_765_324_800,
    tag: { type: "tag", id: "8101", name: "VIP" },
    contact: { type: "contact", id: "6318db7dfb80c614fe1792b5" },
  }),
  companyDeleted: notification("company.deleted", { type: "company", id: "65c000000001co" }),
  conversationDeleted: notification("conversation.deleted", {
    type: "conversation",
    id: "10000001",
  }),
  callEnded: notification("call.ended", {
    type: "call",
    id: "30000001",
    conversation_id: "10000001",
  }),
  ticket: notification("ticket.state.updated", { type: "ticket", id: "20000001" }),
  article: notification("article.updated", { type: "article", id: "9301" }),
  surveyAnswer: notification("content_stat.survey", {
    type: "content_stat.survey",
    created_at: "2022-10-11T15:01:07.000Z",
    content_stat: {
      id: 2,
      content_type: "survey",
      content_id: 2,
      stat_type: "answer",
      ruleset_id: 29,
      content_title: "Untitled",
      ruleset_version_id: -1,
      receipt_id: 1,
      tags: { type: "list", has_more: false, data: [], total_count: 0 },
    },
    contact: { type: "contact", id: "6318db7dfb80c614fe1792b5" },
    answer: {
      answered_at: "2022-10-11T15:01:07.000Z",
      question_id: 2,
      question_text: "Rate your experience!",
      response: "Great",
    },
  }),
  execution: notification("data_connector.execution.completed", {
    type: "data_connector.execution",
    id: "987654321",
    action_id: "123456789",
    success: false,
  }),
  other: notification("admin.logged_in", { type: "admin", id: "991001" }),
};

it.effect("sends each topic to its tables", () =>
  Effect.gen(function* () {
    const result = yield* Effect.forEach(Object.entries(samples), ([name, sample]) =>
      Effect.map(deliveries(sample), (sends) => [name, sends] as const),
    );
    expect(Object.fromEntries(result)).toMatchInlineSnapshot(`
      {
        "article": [
          [
            "articles",
            {
              "deleted": false,
              "id": "",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
        ],
        "callEnded": [
          [
            "calls",
            {
              "deleted": false,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "call_transcript_turns",
            {
              "deleted": false,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
        ],
        "companyDeleted": [
          [
            "companies",
            {
              "deleted": true,
              "id": "65c000000001co",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
        ],
        "conversationDeleted": [
          [
            "conversations",
            {
              "deleted": true,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "conversation_parts",
            {
              "deleted": true,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "conversation_handling_events",
            {
              "deleted": true,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "conversation_team_segments",
            {
              "deleted": true,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "side_conversation_parts",
            {
              "deleted": true,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "conversation_hitl_events",
            {
              "deleted": true,
              "id": "10000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
        ],
        "execution": [
          [
            "data_connector_executions",
            {
              "data_connector_id": "123456789",
              "id": "987654321",
            },
          ],
        ],
        "merged": [
          [
            "contacts",
            {
              "deleted": false,
              "id": "6318db7dfb80c614fe1792b5",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "contacts",
            {
              "deleted": true,
              "id": "6318db7dfb80c614fe1792aa",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
        ],
        "other": [],
        "surveyAnswer": [
          [
            "content_stats",
            {
              "answers": "{"answered_at":"2022-10-11T15:01:07.000Z","question_id":2,"question_text":"Rate your experience!","response":"Great"}",
              "company_id": undefined,
              "contact_id": "6318db7dfb80c614fe1792b5",
              "content_id": "2",
              "content_title": "Untitled",
              "content_type": "survey",
              "created_at": 2022-10-11T15:01:07.000Z,
              "id": "2",
              "receipt_id": "1",
              "ruleset_id": "29",
              "ruleset_version_id": "-1",
              "stat_type": "answer",
              "tag_ids": [],
            },
          ],
        ],
        "tagged": [
          [
            "contacts",
            {
              "deleted": false,
              "id": "6318db7dfb80c614fe1792b5",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
        ],
        "ticket": [
          [
            "tickets",
            {
              "deleted": false,
              "id": "20000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
          [
            "ticket_parts",
            {
              "deleted": false,
              "id": "20000001",
              "time": 2025-12-10T00:00:00.000Z,
            },
          ],
        ],
      }
    `);
  }),
);
