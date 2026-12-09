import type { Demo } from "@useairfoil/connector-kit";

import type { SetupRows } from "./tables";

import {
  clock,
  contactCount,
  contactId,
  contactListId,
  folders,
  groupId,
  members,
  ownerId,
  workgroupId,
} from "./shared";

const categories = [
  ["customer_feedback", "Customer Feedback"],
  ["events", "Events"],
  ["human_resources", "Human Resources"],
  ["market_research", "Market Research"],
] as const;

const templates = [
  ["293", "Customer Satisfaction Survey", "customer_feedback", 10],
  ["607", "Employee Engagement Survey", "human_resources", 42],
  ["412", "Event Feedback Survey", "events", 12],
  ["518", "Product Market Fit Survey", "market_research", 8],
] as const;

const languages = [
  ["en", "English", "English"],
  ["es", "Spanish", "español"],
  ["fr", "French", "français"],
  ["de", "German", "Deutsch"],
  ["pt_BR", "Portuguese (Brazil)", "português (Brasil)"],
] as const;

/** A team of four with an address book, folders and the template library. */
export const setupRows = (context: Demo.DemoContext): SetupRows => {
  const { faker, now } = context;
  const { daysAgo } = clock(context);
  const readAt = now;
  const created = daysAgo(700);
  const [owner] = members;

  return {
    users: [
      {
        id: ownerId,
        username: "maya.okafor",
        first_name: owner[1],
        last_name: owner[2],
        email: "maya.okafor@example.com",
        email_verified: true,
        language: "en",
        account_type: "team_advantage",
        date_created: created,
        date_last_login: daysAgo(0.1),
        sso_connections: ["google"],
        features: JSON.stringify({ collector_create_limit: -1, num_free_responses: -1 }),
        question_types: null,
        readAt,
      },
    ],
    groups: [
      {
        id: groupId,
        name: "Northwind Research",
        member_count: members.length,
        max_invites: 10,
        date_created: created,
        readAt,
      },
    ],
    group_members: members.map(([id, first, last, type], index) => ({
      key: `${groupId}:${id}`,
      group_id: groupId,
      id: String(9100 + index),
      user_id: id,
      username: `${first}.${last}`.toLowerCase(),
      first_name: first,
      last_name: last,
      email: `${first}.${last}@example.com`.toLowerCase(),
      type,
      status: "active",
      language: "en",
      readAt,
    })),
    roles: [
      ["designer", "Survey designer", ["design.full_access", "collect.full_access"]],
      ["analyst", "Analyst", ["analyze.full_access"]],
    ].map(([id, name, privileges]) => ({
      id: `role-${id}`,
      name: String(name),
      description: `Can work as a ${String(name).toLowerCase()}.`,
      is_enabled: true,
      is_system_role: false,
      privileges: [...privileges],
      created_at: created,
      updated_at: created,
      readAt,
    })),
    workgroups: [
      {
        id: workgroupId,
        name: "Customer insights",
        description: "Surveys for the customer team.",
        organization_id: groupId,
        is_visible: true,
        members_count: 3,
        default_role: JSON.stringify({ id: "role-analyst", name: "Analyst" }),
        metadata: null,
        created_at: daysAgo(300),
        updated_at: daysAgo(30),
        readAt,
      },
    ],
    workgroup_members: members.slice(0, 3).map(([id], index) => ({
      key: `${workgroupId}:${id}`,
      workgroup_id: workgroupId,
      id,
      is_workgroup_owner: index === 0,
      role_assignment_id: `ra-${id}`,
      status: "active",
      created_at: daysAgo(300 - index * 20),
      updated_at: daysAgo(300 - index * 20),
      readAt,
    })),
    survey_folders: folders.map(([id, title], index) => ({
      id,
      title,
      num_surveys: 4 - index,
      readAt,
    })),
    survey_categories: categories.map(([id, name]) => ({ id, name, readAt })),
    survey_templates: templates.map(([id, name, category, questions]) => ({
      id,
      name,
      title: name,
      description: `A ready-made ${name.toLowerCase()}.`,
      category,
      num_questions: questions,
      available: true,
      preview_link: `https://www.surveymonkey.com/r/Preview/?sm=${faker.string.alphanumeric(40)}`,
      readAt,
    })),
    team_survey_templates: [
      {
        team_template_id: "71623",
        name: "Northwind NPS",
        survey_id: "529236341",
        readAt,
      },
    ],
    survey_languages: languages.map(([id, name, native_name]) => ({
      id,
      name,
      native_name,
      readAt,
    })),
    contact_fields: Array.from({ length: 6 }, (_, index) => ({
      id: String(index + 1),
      label: index === 0 ? "Company" : index === 1 ? "Plan" : `Custom ${index + 1}`,
      readAt,
    })),
    contact_lists: [{ id: contactListId, name: "Customers", readAt }],
    contacts: Array.from({ length: contactCount }, (_, index) => {
      const first = faker.person.firstName();
      const last = faker.person.lastName();
      return {
        id: contactId(index),
        first_name: first,
        last_name: last,
        email: faker.internet.exampleEmail({ firstName: first, lastName: last }).toLowerCase(),
        phone_number: faker.helpers.maybe(() => faker.phone.number({ style: "international" })),
        status: faker.helpers.weightedArrayElement([
          { weight: 18, value: "active" },
          { weight: 1, value: "optout" },
          { weight: 1, value: "bounced" },
        ]),
        custom_fields: new Map([
          ["1", faker.company.name()],
          ["2", faker.helpers.arrayElement(["Starter", "Growth", "Scale"])],
        ]),
        readAt,
      };
    }),
    contact_list_members: Array.from({ length: contactCount }, (_, index) => ({
      key: `${contactListId}:${contactId(index)}`,
      contact_list_id: contactListId,
      contact_id: contactId(index),
      readAt,
    })),
    webhooks: [
      {
        id: "1204518",
        name: "Completed responses",
        event_type: "response_completed",
        object_type: "survey",
        object_ids: ["529236341"],
        subscription_url: "https://hooks.northwind.example/surveymonkey",
        readAt,
      },
    ],
  };
};
