export const contactTopics = [
  "contact.user.created",
  "contact.user.updated",
  "contact.lead.created",
  "contact.lead.updated",
  "contact.lead.added_email",
  "contact.lead.signed_up",
  "contact.email.updated",
  "contact.user.tag.created",
  "contact.user.tag.deleted",
  "contact.lead.tag.created",
  "contact.lead.tag.deleted",
  "contact.subscribed",
  "contact.unsubscribed",
  "contact.unarchived",
  "contact.archived",
  "contact.deleted",
  "contact.merged",
] as const;

export const companyTopics = [
  "company.created",
  "company.updated",
  "company.deleted",
  "company.contact.attached",
  "company.contact.detached",
] as const;

export const conversationTopics = [
  "conversation.user.created",
  "conversation.user.replied",
  "conversation.admin.single.created",
  "conversation.admin.replied",
  "conversation.admin.replied.translated",
  "conversation.admin.noted",
  "conversation.admin.assigned",
  "conversation.admin.open.assigned",
  "conversation.admin.opened",
  "conversation.admin.closed",
  "conversation.admin.snoozed",
  "conversation.admin.unsnoozed",
  "conversation.operator.replied",
  "conversation.priority.updated",
  "conversation.rating.added",
  "conversation.read",
  "conversation.contact.attached",
  "conversation.contact.detached",
  "conversation.company.updated",
  "conversation.deleted",
  "conversation_part.redacted",
  "conversation_part.tag.created",
] as const;

export const callTopics = [
  "call.started",
  "call.ended",
  "call.transcription_available",
  "call.recording_available",
] as const;

export const ticketTopics = [
  "ticket.created",
  "ticket.state.updated",
  "ticket.note.created",
  "ticket.admin.assigned",
  "ticket.team.assigned",
  "ticket.contact.attached",
  "ticket.contact.detached",
  "ticket.attribute.updated",
  "ticket.admin.replied",
  "ticket.admin.replied.translated",
  "ticket.contact.replied",
  "ticket.closed",
  "ticket.rating.provided",
  "ticket.resolved",
  "ticket.admin.snoozed",
  "ticket.admin.unsnoozed",
] as const;

export const contentStatTopics = [
  "content_stat.banner",
  "content_stat.carousel",
  "content_stat.chat",
  "content_stat.checklist",
  "content_stat.custom_bot",
  "content_stat.email",
  "content_stat.news_item",
  "content_stat.post",
  "content_stat.push",
  "content_stat.series",
  "content_stat.series.webhook",
  "content_stat.sms",
  "content_stat.survey",
  "content_stat.tooltip_group",
  "content_stat.tour",
] as const;

export const eventTopic = "event.created";
export const executionTopic = "data_connector.execution.completed";

/** Lists read again in full when one of their records changes. */
export const listTopics = {
  admins: ["admin.added_to_workspace", "admin.removed_from_workspace", "admin.away_mode_updated"],
  articles: [
    "article.created",
    "article.updated",
    "article.published",
    "article.unpublished",
    "article.deleted",
  ],
  internal_articles: [
    "internal_article.created",
    "internal_article.updated",
    "internal_article.deleted",
  ],
  audiences: ["audience.created", "audience.updated", "audience.deleted"],
  dynamic_contents: [
    "dynamic_content.created",
    "dynamic_content.updated",
    "dynamic_content.deleted",
  ],
  content_import_sources: [
    "content_import_source.created",
    "content_import_source.updated",
    "content_import_source.deleted",
  ],
} as const;

const conversationResources = [
  "conversations",
  "conversation_parts",
  "conversation_handling_events",
  "conversation_team_segments",
  "side_conversation_parts",
  "conversation_hitl_events",
] as const;

export const webhookSubscriptions = [
  { resource: "contacts", types: contactTopics },
  { resource: "data_events", types: [eventTopic] },
  { resource: "companies", types: companyTopics },
  ...conversationResources.map((resource) => ({ resource, types: conversationTopics })),
  { resource: "calls", types: callTopics },
  { resource: "call_transcript_turns", types: callTopics },
  { resource: "tickets", types: ticketTopics },
  { resource: "ticket_parts", types: ticketTopics },
  { resource: "content_stats", types: contentStatTopics },
  { resource: "data_connector_executions", types: [executionTopic] },
  ...Object.entries(listTopics).map(([resource, types]) => ({ resource, types })),
];
