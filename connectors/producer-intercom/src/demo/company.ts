import type { Demo } from "@useairfoil/connector-kit";

import { Array as Arr } from "effect";

import {
  admins,
  dataConnectorId,
  segments,
  subscriptionTypeId,
  tags,
  teams,
  ticketStates,
  ticketType,
} from "./setup";

const industries = ["Software", "Retail", "Logistics", "Healthcare", "Education", "Finance"];
const plans = ["Starter", "Growth", "Enterprise"];
const questions = [
  ["Can't export my report", "When I click export, nothing happens."],
  ["Invoice has the wrong address", "Our new billing address isn't on the last invoice."],
  ["How do I add more seats?", "We hired three people and need seats for them."],
  ["Slack alerts stopped", "We stopped getting alerts in Slack since yesterday."],
] as const;

const pick = <A>(list: ReadonlyArray<A>, index: number): A =>
  Arr.getUnsafe(list, index % list.length);

/**
 * One group is one customer company: 3 contacts with notes and events, 2
 * conversations with their parts and a call, and 1 ticket.
 */
export const companyRows = (index: number, { faker, now }: Demo.DemoContext) => {
  const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000);
  const start = 24 * (30 + (index % 300));
  const created = ago(start + 24 * 200);
  const companyName = faker.company.name();
  const domain = `${faker.internet.domainWord()}${index}.example`;
  const companyId = `65c${String(index).padStart(9, "0")}co`;
  const admin = pick(admins, index);
  const team = pick(teams, index);
  const tag = pick(tags, index);

  const makeContact = (n: number) => {
    const first = faker.person.firstName();
    const last = faker.person.lastName();
    return {
      id: `65c${String(index * 3 + n).padStart(9, "0")}ct`,
      role: n === 2 ? "lead" : "user",
      name: `${first} ${last}`,
      email: `${first}.${last}@${domain}`.toLowerCase(),
      external_id: n === 2 ? null : `usr_${index * 3 + n}`,
    };
  };
  const owner = makeContact(0);
  const contacts = [owner, makeContact(1), makeContact(2)];

  const makeConversation = (n: number) => ({
    id: String(10_000_000 + index * 2 + n),
    question: pick(questions, index * 2 + n),
    created_at: ago(start - n * 48),
    open: n === 1,
  });
  const first = makeConversation(0);
  const conversations = [first, makeConversation(1)];
  const ticketId = String(20_000_000 + index);
  const callId = String(30_000_000 + index);

  const partsOf = (conversation: (typeof conversations)[number]) => {
    const [subject, body] = conversation.question;
    const at = (minutes: number) => new Date(conversation.created_at.getTime() + minutes * 60_000);
    const part = (n: number, part_type: string, minutes: number, extra: object) => ({
      id: `${conversation.id}${n}`,
      conversation_id: conversation.id,
      part_type,
      created_at: at(minutes),
      updated_at: at(minutes),
      redacted: false,
      ...extra,
    });
    return [
      part(1, "assignment", 2, {
        author: { type: "bot", id: "990001", name: "Fin" },
        assigned_to: { type: "team", id: team[0] },
        team_assignee_id: team[0],
      }),
      part(2, "comment", 14, {
        body: `<p>Thanks for reaching out about "${subject}". Let me check.</p>`,
        author: { type: "admin", id: admin[0], name: admin[1] },
      }),
      part(3, "comment", 30, {
        body: `<p>${body} It still happens today.</p>`,
        author: { type: "user", id: owner.id, name: owner.name, email: owner.email },
      }),
      part(4, "note", 36, {
        body: "<p>Looks like the known export bug. Linked to the ticket.</p>",
        author: { type: "admin", id: admin[0], name: admin[1] },
      }),
      ...(conversation.open
        ? []
        : [
            part(5, "close", 90, {
              body: "<p>This is fixed now. Let us know if it comes back.</p>",
              author: { type: "admin", id: admin[0], name: admin[1] },
              state: "closed",
            }),
          ]),
    ];
  };

  return {
    companies: [
      {
        id: companyId,
        company_id: `acct_${index}`,
        name: companyName,
        plan: { id: String((index % plans.length) + 1), name: pick(plans, index) },
        size: faker.number.int({ min: 5, max: 2000 }),
        website: `https://${domain}`,
        industry: pick(industries, index),
        monthly_spend: pick([49, 249, 1200], index),
        session_count: faker.number.int({ min: 20, max: 4000 }),
        user_count: 2,
        remote_created_at: created,
        created_at: created,
        updated_at: ago(start - 72),
        last_request_at: ago(start - 96),
        custom_attributes: new Map([["renewal_date", "2027-03-01"]]),
        tag_ids: [tag[0]],
        segment_ids: [],
      },
    ],
    company_notes: [
      {
        id: `cn${index}`,
        company_id: companyId,
        author_id: admin[0],
        body: "<p>Renewal call booked for next quarter.</p>",
        created_at: ago(start),
        readAt: now,
      },
    ],
    contacts: contacts.map((contact, n) => ({
      ...contact,
      email_domain: domain,
      phone: n === 0 ? "+353 1 555 0142" : null,
      owner_id: admin[0],
      has_hard_bounced: false,
      marked_email_as_spam: false,
      unsubscribed_from_emails: n === 1,
      created_at: ago(start + 24 * (190 - n * 10)),
      updated_at: ago(start - 72),
      signed_up_at: contact.role === "user" ? ago(start + 24 * 190) : null,
      last_seen_at: ago(start - 96 - n),
      browser: "chrome",
      os: "OS X 14.5",
      custom_attributes: new Map([
        ["plan", pick(plans, index)],
        ["seats", String(5 + n)],
      ]),
      location: { country: "Ireland", city: "Dublin", country_code: "IRL" },
      tag_ids: n === 0 ? [tag[0]] : [],
      company_ids: contact.role === "user" ? [companyId] : [],
      opted_in_subscription_type_ids: [],
      opted_out_subscription_type_ids: n === 1 ? [subscriptionTypeId] : [],
    })),
    contact_notes: [
      {
        id: `nt${index}`,
        contact_id: owner.id,
        author_id: admin[0],
        body: "<p>Main admin on their side. Prefers email.</p>",
        created_at: ago(start + 24),
        readAt: now,
      },
    ],
    contact_segments: contacts
      .filter(({ role }) => role === "user")
      .map((contact) => {
        const [segmentId] = pick(segments, 0);
        return {
          key: `${segmentId}:${contact.id}`,
          segment_id: segmentId,
          contact_id: contact.id,
          readAt: now,
        };
      }),
    contact_activities: contacts.map((contact, n) => ({
      id: `ca${index * 3 + n}`,
      event_type: "contact_created",
      contact_id: contact.id,
      external_id: contact.external_id,
      role: contact.role,
      created_at: ago(start + 24 * (190 - n * 10)),
    })),
    data_events: contacts
      .filter(({ role }) => role === "user")
      .flatMap((contact, n) =>
        ["report-exported", "invited-teammate"].map((event_name, e) => ({
          id: `ev${index}${n}${e}`,
          contact_id: contact.id,
          event_name,
          created_at: ago(start - 100 - e * 5),
          metadata: new Map([["source", "web"]]),
        })),
      ),
    conversations: conversations.map((conversation) => {
      const [title, body] = conversation.question;
      return {
        id: conversation.id,
        title,
        created_at: conversation.created_at,
        updated_at: new Date(conversation.created_at.getTime() + 90 * 60_000),
        open: conversation.open,
        state: conversation.open ? "open" : "closed",
        read: true,
        priority: "not_priority",
        admin_assignee_id: admin[0],
        team_assignee_id: team[0],
        company: { id: companyId, name: companyName },
        tag_ids: [tag[0]],
        contact_ids: [owner.id],
        teammate_ids: [admin[0]],
        source: {
          type: "conversation",
          id: conversation.id,
          delivered_as: "customer_initiated",
          subject: title,
          body: `<p>${body}</p>`,
          author: { type: "user", id: owner.id, name: owner.name, email: owner.email },
        },
        statistics: {
          time_to_admin_reply: 720,
          time_to_first_close: conversation.open ? null : 5400,
          count_reopens: 0,
          count_assignments: 1,
          count_conversation_parts: conversation.open ? 4 : 5,
        },
        custom_attributes: new Map([["Product area", "Billing"]]),
        ai_agent_participated: true,
        channel: { initial: "messenger", current: "messenger" },
      };
    }),
    conversation_parts: conversations.flatMap(partsOf),
    conversation_handling_events: conversations.flatMap((conversation) =>
      ["resumed", "paused"].map((type, n) => ({
        key: `${conversation.id}:${n}`,
        conversation_id: conversation.id,
        teammate: { type: "admin", id: admin[0], name: admin[1] },
        type,
        timestamp: new Date(conversation.created_at.getTime() + (14 + n * 60) * 60_000),
        reason: n === 1 ? "Waiting on customer" : null,
      })),
    ),
    conversation_team_segments: conversations.map((conversation) => ({
      key: `${conversation.id}:0`,
      conversation_id: conversation.id,
      team: { id: team[0], name: team[1] },
      started_at: new Date(conversation.created_at.getTime() + 2 * 60_000),
      ended_at: conversation.open
        ? null
        : new Date(conversation.created_at.getTime() + 90 * 60_000),
      start_reason: "assignment",
      end_reason: conversation.open ? null : "closed",
      readAt: now,
    })),
    side_conversation_parts: [
      {
        id: `${first.id}9`,
        conversation_id: first.id,
        side_conversation_id: `sc${first.id}`,
        part_type: "comment",
        body: "<p>Engineering: can you confirm the export fix shipped?</p>",
        author: { type: "admin", id: admin[0], name: admin[1] },
        created_at: new Date(first.created_at.getTime() + 40 * 60_000),
        updated_at: new Date(first.created_at.getTime() + 40 * 60_000),
      },
    ],
    conversation_hitl_events: [
      {
        key: `${first.id}:0`,
        conversation_id: first.id,
        hitl_cycle_id: `hc${first.id}`,
        event_type: "fin_draft_proposed",
        conversation_part_id: `${first.id}2`,
        rule_name: "Billing replies need review",
        created_at: new Date(first.created_at.getTime() + 10 * 60_000),
      },
    ],
    calls: [
      {
        id: callId,
        conversation_id: first.id,
        admin_id: admin[0],
        contact_id: owner.id,
        state: "completed",
        call_type: "phone",
        direction: "inbound",
        ended_reason: "completed",
        initiated_at: new Date(first.created_at.getTime() + 50 * 60_000),
        answered_at: new Date(first.created_at.getTime() + 51 * 60_000),
        ended_at: new Date(first.created_at.getTime() + 57 * 60_000),
        created_at: new Date(first.created_at.getTime() + 50 * 60_000),
        updated_at: new Date(first.created_at.getTime() + 58 * 60_000),
        duration: 420,
        talk_time: 360,
        queue_time: 45,
        hold_time: 15,
      },
    ],
    call_transcript_turns: [
      [admin[1], "admin", "Hi, this is Acme support. How can I help?"],
      [owner.name, "user", "Our report export still fails."],
      [admin[1], "admin", "Thanks. I'll open a bug ticket and keep you posted."],
    ].map(([speaker_name, speaker_type, content], n) => ({
      key: `${callId}:${n}`,
      call_id: callId,
      start_time: n * 8,
      end_time: n * 8 + 6.5,
      speaker_type,
      speaker_name,
      content,
      call_updated_at: new Date(first.created_at.getTime() + 58 * 60_000),
    })),
    tickets: [
      {
        id: ticketId,
        ticket_id: String(400 + index),
        category: "Customer",
        channel: "messenger",
        ticket_attributes: new Map([
          ["_default_title_", "Report export fails"],
          ["Severity", "High"],
        ]),
        ticket_state: {
          id: ticketStates[1][0],
          category: ticketStates[1][1],
          internal_label: ticketStates[1][2],
          external_label: ticketStates[1][3],
        },
        ticket_type: ticketType,
        contact_ids: [owner.id],
        admin_assignee_id: admin[0],
        team_assignee_id: "7003",
        company_id: companyId,
        created_at: new Date(first.created_at.getTime() + 40 * 60_000),
        updated_at: new Date(first.created_at.getTime() + 24 * 60 * 60_000),
        open: true,
        is_shared: true,
      },
    ],
    ticket_parts: [
      [ticketStates[0], null],
      [ticketStates[1], ticketStates[0]],
    ].map(([state, previous], n) => ({
      id: `${ticketId}${n}`,
      ticket_id: ticketId,
      part_type: "ticket_state_updated_by_admin",
      ticket_state: state?.[1],
      previous_ticket_state: previous?.[1] ?? null,
      author: { type: "admin", id: admin[0], name: admin[1] },
      created_at: new Date(first.created_at.getTime() + (40 + n * 600) * 60_000),
      updated_at: new Date(first.created_at.getTime() + (40 + n * 600) * 60_000),
    })),
    content_stats: contacts.flatMap((contact, n) =>
      ["receipt", "open"].map((stat_type, s) => ({
        id: String(50_000_000 + index * 6 + n * 2 + s),
        content_type: "email",
        content_id: "77101",
        content_title: "Your trial ends in 3 days",
        stat_type,
        ruleset_id: "77001",
        tag_ids: [],
        contact_id: contact.id,
        created_at: ago(start - 200 - s * 2),
      })),
    ),
    data_connector_executions: [
      {
        id: `ex${index}`,
        data_connector_id: dataConnectorId,
        success: index % 7 !== 0,
        http_status: index % 7 === 0 ? 502 : 200,
        http_method: "get",
        error_type: index % 7 === 0 ? "http_error" : null,
        execution_time_ms: faker.number.int({ min: 80, max: 900 }),
        source_type: "fin",
        conversation_id: first.id,
        request_url: `https://shop.acme.example/api/orders/${1000 + index}`,
        created_at: new Date(first.created_at.getTime() + 5 * 60_000),
      },
    ],
    custom_object_instances: [
      {
        key: `Order:${index}`,
        id: String(index),
        type: "Order",
        external_id: `order_${1000 + index}`,
        custom_attributes: new Map([
          ["order_number", `ORDER-${1000 + index}`],
          ["total_amount", String(pick([99.99, 149.5, 420], index))],
        ]),
        created_at: ago(start + 48),
        updated_at: ago(start + 48),
        readAt: now,
      },
    ],
  };
};
