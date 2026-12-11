import type { Demo } from "@useairfoil/connector-kit";

export const admins = [
  ["991001", "Maya Chen", "Support lead", "Admin"],
  ["991002", "Daniel Okafor", "Support engineer", "Teammate"],
  ["991003", "Sofia Rossi", "Customer success manager", "Teammate"],
  ["991004", "Liam Walsh", "Support engineer", "Teammate"],
  ["991005", "Priya Natarajan", "Solutions engineer", "Teammate"],
] as const;

export const teams = [
  ["7001", "Tier 1 support", ["991002", "991004"]],
  ["7002", "Billing", ["991003"]],
  ["7003", "Technical escalations", ["991001", "991005"]],
] as const;

export const tags = [
  ["8101", "VIP"],
  ["8102", "Bug"],
  ["8103", "Feature request"],
  ["8104", "Billing question"],
  ["8105", "Churn risk"],
] as const;

export const segments = [
  ["seg_active", "Active users", "user"],
  ["seg_trial", "Trial ending soon", "user"],
  ["seg_leads", "New leads", "contact"],
] as const;

export const ticketType = { id: "31", name: "Bug report" };

export const ticketStates = [
  ["4101", "submitted", "Submitted", "Submitted"],
  ["4102", "in_progress", "In progress", "We're on it"],
  ["4103", "waiting_on_customer", "Waiting on customer", "Waiting for you"],
  ["4104", "resolved", "Resolved", "Resolved"],
] as const;

export const helpCenterId = "51";
export const dataConnectorId = "3301";
export const subscriptionTypeId = "6601";

const roles = [
  ["601", "Admin", "Full access to the workspace."],
  ["602", "Teammate", "Answers conversations and tickets."],
] as const;

const collections = [
  ["9201", "Getting started", "Set up your account and invite your team."],
  ["9202", "Billing and plans", "Invoices, payment methods and plan changes."],
  ["9203", "Integrations", "Connect your tools."],
] as const;

const articles = [
  ["9301", "9201", "How to invite teammates"],
  ["9302", "9201", "Set up single sign-on"],
  ["9303", "9202", "Update your payment method"],
  ["9304", "9202", "Download past invoices"],
  ["9305", "9203", "Connect Slack"],
] as const;

const days = (now: Date, count: number) => new Date(now.getTime() - count * 86_400_000);

/** The workspace: teammates, settings and help content. */
export const setupRows = ({ now }: Demo.DemoContext) => {
  const readAt = now;
  const created = days(now, 400);
  const updated = days(now, 20);
  const html = (text: string) => `<p>${text}</p>`;
  return {
    admins: admins.map(([id, name, job_title, role], index) => ({
      id,
      type: "admin",
      name,
      email: `${name.toLowerCase().replace(" ", ".")}@acme.example`,
      job_title,
      away_mode_enabled: index === 4,
      away_mode_reassign: index === 4,
      away_status_reason_id: index === 4 ? "1201" : null,
      has_inbox_seat: true,
      team_ids: teams.filter(([, , members]) => members.some((m) => m === id)).map(([t]) => t),
      role: { id: role === "Admin" ? "601" : "602", name: role },
      readAt,
    })),
    teams: teams.map(([id, name, admin_ids]) => ({
      id,
      name,
      admin_ids: [...admin_ids],
      assignment_limit: 10,
      distribution_method: "balanced_assignment",
      readAt,
    })),
    team_metrics: teams.flatMap(([team_id, , members]) =>
      members.map((admin_id, index) => ({
        id: `${team_id}:${admin_id}`,
        team_id,
        admin_id,
        open: 6 + index * 3,
        idle: index,
        snoozed: 2,
        readAt,
      })),
    ),
    roles: roles.map(([id, name, description]) => ({ id, name, description, readAt })),
    away_status_reasons: [
      ["1201", "On a break", "☕"],
      ["1202", "In a meeting", "📅"],
      ["1203", "Out sick", "🤒"],
    ].map(([id, label, emoji], order) => ({
      id,
      label,
      emoji,
      order,
      deleted: false,
      readAt,
    })),
    office_hours_schedules: [
      {
        id: "1501",
        name: "Support hours",
        time_zone_name: "Europe/Dublin",
        time_intervals: JSON.stringify(
          [1, 2, 3, 4, 5].map((day) => ({ day_of_week: day, start_minute: 480, end_minute: 1080 })),
        ),
        twenty_four_seven: false,
        created_at: created,
        updated_at: updated,
        readAt,
      },
    ],
    office_hours_exceptions: [
      ["1601", "12-25", "Christmas Day"],
      ["1602", "01-01", "New Year's Day"],
    ].map(([id, date, name]) => ({
      id,
      office_hours_schedule_id: "1501",
      exception_date: `${now.getUTCFullYear()}-${date}`,
      exception_type: "closed",
      name,
      recurring_annually: true,
      created_at: created,
      updated_at: updated,
      readAt,
    })),
    tags: tags.map(([id, name]) => ({ id, name, readAt })),
    segments: segments.map(([id, name, person_type], index) => ({
      id,
      name,
      person_type,
      count: [1840, 212, 96][index],
      created_at: created,
      updated_at: updated,
      readAt,
    })),
    data_attributes: [
      ["contact", "plan", "string", true],
      ["contact", "seats", "integer", true],
      ["contact", "email", "string", false],
      ["company", "industry", "string", false],
      ["company", "renewal_date", "date", true],
    ].map(([model, name, data_type, custom]) => ({
      key: `${model}:${name}`,
      id: custom ? `${model}-${name}` : null,
      model: String(model),
      name: String(name),
      full_name: custom ? `custom_attributes.${name}` : String(name),
      label: String(name).replace("_", " "),
      data_type: String(data_type),
      api_writable: true,
      custom: Boolean(custom),
      archived: false,
      readAt,
    })),
    conversation_attributes: [
      ["2101", "Product area", "list"],
      ["2102", "Order number", "string"],
    ].map(([id, name, data_type]) => ({
      id,
      name,
      data_type,
      required: false,
      options:
        data_type === "list"
          ? JSON.stringify([{ label: "Billing" }, { label: "Integrations" }, { label: "Mobile" }])
          : null,
      archived: false,
      created_at: created,
      updated_at: updated,
      readAt,
    })),
    subscription_types: [
      {
        id: subscriptionTypeId,
        state: "live",
        consent_type: "opt_out",
        content_types: ["email"],
        default_translation: {
          name: "Product updates",
          description: "News about new features.",
          locale: "en",
        },
        readAt,
      },
    ],
    ticket_types: [
      {
        ...ticketType,
        category: "Customer",
        description: "Something isn't working as it should.",
        icon: "🐞",
        archived: false,
        is_internal: false,
        ticket_state_ids: ticketStates.map(([id]) => id),
        created_at: created,
        updated_at: updated,
        readAt,
      },
    ],
    ticket_type_attributes: [
      ["4201", "_default_title_", "string"],
      ["4202", "_default_description_", "string"],
      ["4203", "Severity", "list"],
    ].map(([id, name, data_type], order) => ({
      id,
      ticket_type_id: ticketType.id,
      name,
      data_type,
      order,
      required_to_create: order === 0,
      visible_to_contacts: true,
      default: order < 2,
      archived: false,
      readAt,
    })),
    ticket_states: ticketStates.map(([id, category, internal_label, external_label]) => ({
      id,
      category,
      internal_label,
      external_label,
      archived: false,
      readAt,
    })),
    macros: [
      ["7701", "Refund approved", "Your refund is on its way. It can take 5 to 10 days."],
      ["7702", "Ask for logs", "Could you send us the logs from the last time this happened?"],
    ].map(([id, name, text]) => ({
      id,
      name,
      body: html(text),
      body_text: text,
      visible_to: "everyone",
      available_on: ["inbox"],
      created_at: created,
      updated_at: updated,
      readAt,
    })),
    help_centers: [
      {
        id: helpCenterId,
        identifier: "acme",
        display_name: "Acme Help Center",
        url: "https://help.acme.example",
        website_turned_on: true,
        default: true,
        locales: ["en"],
        created_at: created,
        updated_at: updated,
        readAt,
      },
    ],
    help_center_collections: collections.map(([id, name, description], order) => ({
      id,
      name,
      description,
      url: `https://help.acme.example/en/collections/${id}`,
      order,
      default_locale: "en",
      help_center_id: helpCenterId,
      created_at: created,
      updated_at: updated,
      readAt,
    })),
    help_center_redirects: [
      {
        id: "9901",
        help_center_id: helpCenterId,
        from_url: "https://help.acme.example/old/invite-team",
        locale: "en",
        target_type: "article",
        target_id: "9301",
        readAt,
      },
    ],
    articles: articles.map(([id, collection, title], index) => ({
      id,
      title,
      body: html(`${title}, step by step.`),
      author_id: admins[index % admins.length]?.[0],
      state: index === 4 ? "draft" : "published",
      url: `https://help.acme.example/en/articles/${id}`,
      parent_ids: [collection],
      default_locale: "en",
      has_unpublished_changes: false,
      ai_chatbot_availability: true,
      ai_copilot_availability: true,
      created_at: days(now, 300 - index * 20),
      updated_at: days(now, 10 + index),
      readAt,
    })),
    article_versions: articles.flatMap(([id, , title], index) =>
      [0, 1].map((version) => ({
        id: `${id}${version}`,
        article_id: id,
        title,
        author_id: admins[index % admins.length]?.[0],
        created_by_id: admins[index % admins.length]?.[0],
        created_via: "editor",
        state: version === 1 ? "published" : "draft",
        created_at: days(now, 300 - index * 20 - version * 5),
        readAt,
      })),
    ),
    internal_articles: [
      {
        id: "9401",
        title: "How we handle refunds",
        body: html("Refunds over $500 need a lead to approve."),
        owner_id: "991001",
        author_id: "991001",
        locale: "en",
        ai_copilot_availability: true,
        created_at: created,
        updated_at: updated,
        readAt,
      },
    ],
    folders: [
      { id: "9501", name: "Support playbooks", emoji: "📘", content_count: 4, readAt },
      { id: "9502", name: "Billing", emoji: "💳", content_count: 2, readAt },
    ],
    content_snippets: [
      {
        id: "9601",
        title: "Refund window",
        locale: "en",
        body_markdown: "Refunds are possible within 30 days of payment.",
        ai_chatbot_availability: true,
        ai_copilot_availability: true,
        created_at: created,
        updated_at: updated,
        readAt,
      },
    ],
    dynamic_contents: [
      {
        id: "9651",
        name: "Support email",
        key: "support_email",
        content_type: "inline",
        default_locale: "en",
        variations: JSON.stringify([{ locale: "en", content: "support@acme.example" }]),
        created_at: created,
        updated_at: updated,
        readAt,
      },
    ],
    news_items: [
      {
        id: "9701",
        title: "New: export your reports to CSV",
        body: html("You can now export any report to CSV."),
        sender_id: "991003",
        state: "live",
        newsfeed_assignments: JSON.stringify([{ newsfeed_id: 9751, published_at: 1_700_000_000 }]),
        labels: ["New feature"],
        reactions: ["👍", "🎉"],
        deliver_silently: false,
        published_at: days(now, 14),
        created_at: days(now, 15),
        updated_at: days(now, 14),
        readAt,
      },
    ],
    newsfeeds: [{ id: "9751", name: "Product updates", readAt }],
    audiences: [
      {
        id: "9801",
        name: "Paying customers",
        predicates: JSON.stringify([{ attribute: "plan", comparison: "ne", value: "free" }]),
        readAt,
      },
    ],
    brands: [
      {
        id: "9851",
        name: "Acme",
        is_default: true,
        help_center_id: helpCenterId,
        default_address_settings_id: "9861",
        readAt,
      },
    ],
    email_settings: [
      {
        id: "9861",
        email: "support@acme.example",
        verified: true,
        domain: "acme.example",
        brand_id: "9851",
        forwarding_enabled: true,
        readAt,
      },
    ],
    data_connectors: [
      {
        id: dataConnectorId,
        name: "Look up order status",
        description: "Reads an order from the shop API.",
        state: "live",
        http_method: "get",
        enforce_auth: true,
        direct_fin_usage: true,
        created_by_admin_id: "991005",
        updated_by_admin_id: "991005",
        created_at: created,
        updated_at: updated,
        readAt,
      },
    ],
    data_connector_versions: [
      ["3401", "previously_live", 200],
      ["3402", "live", 20],
    ].map(([entity_version_id, status, age]) => ({
      entity_version_id: String(entity_version_id),
      data_connector_id: dataConnectorId,
      status: String(status),
      author: { id: "991005", name: "Priya Natarajan" },
      created_at: days(now, Number(age)),
      readAt,
    })),
    external_pages: [
      {
        id: "9901",
        title: "Shipping times",
        url: "https://www.acme.example/shipping",
        locale: "en",
        source_id: "9951",
        fin_availability: true,
        last_ingested_at: days(now, 1),
        readAt,
      },
    ],
    content_import_sources: [
      {
        id: "9951",
        url: "https://www.acme.example",
        status: "active",
        sync_behavior: "automatic",
        last_synced_at: days(now, 1),
        readAt,
      },
    ],
    activity_logs: admins.map(([id, name], index) => ({
      id: `al_${id}`,
      activity_type: "admin_login_success",
      activity_description: `${name} logged in.`,
      performed_by: { type: "admin", id, ip: `203.0.113.${10 + index}` },
      created_at: days(now, index),
    })),
  };
};
