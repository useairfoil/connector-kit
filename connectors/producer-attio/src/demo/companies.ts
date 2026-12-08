import type { Demo } from "@useairfoil/connector-kit";

import {
  activityId,
  choices,
  clock,
  listId,
  memberActor,
  memberEmail,
  memberId,
  members,
  objectId,
  option,
  reference,
  type Rows,
  status,
  text,
  uuid,
  value,
  values,
  webUrl,
} from "./shared";

const hoursApart = 6;

const titleOf = (parent: string, slug: string) =>
  choices.find(([each, attribute]) => each === parent && attribute === slug)?.[2] ?? [];

const jobTitles = ["Head of Operations", "VP Sales", "CTO", "Finance Manager", "Founder"];

export const companyRows = (index: number, context: Demo.DemoContext): Rows => {
  const { faker, now } = context;
  const { hoursAgo } = clock(context);
  const readAt = now;
  const created = hoursAgo(index * hoursApart + faker.number.int({ min: 1, max: 5 }));
  const later = (hours: number) =>
    new Date(Math.min(now.getTime(), created.getTime() + hours * 60 * 60 * 1000));
  const owner = faker.number.int({ min: 0, max: members.length - 1 });
  const id = (kind: number, n = 0) => uuid(kind, index + 1, n);

  const name = faker.company.name();
  const companyDomain = `${faker.helpers.slugify(name.split(/[ ,]/)[0]).toLowerCase()}.example`;
  const companyId = id(0x10);

  const people = Array.from({ length: faker.number.int({ min: 1, max: 3 }) }, (_, n) => {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const email = `${firstName}.${lastName}@${companyDomain}`.toLowerCase();
    const phone = `+1415555${faker.string.numeric(4)}`;
    const row = {
      id: id(0x11, n),
      object_id: objectId("people"),
      created_at: created,
      web_url: webUrl("people", id(0x11, n)),
      values: values({
        name: [
          value(
            "personal-name",
            { first_name: firstName, last_name: lastName, full_name: `${firstName} ${lastName}` },
            created,
          ),
        ],
        email_addresses: [
          value(
            "email-address",
            {
              original_email_address: email,
              email_address: email,
              email_domain: companyDomain,
              email_root_domain: companyDomain,
              email_local_specifier: email.split("@")[0],
            },
            created,
          ),
        ],
        job_title: [text(faker.helpers.arrayElement(jobTitles), created)],
        phone_numbers: [
          value(
            "phone-number",
            { original_phone_number: phone, phone_number: phone, country_code: "US" },
            created,
          ),
        ],
        company: [reference("companies", companyId, created)],
      }),
      readAt,
    };
    return { row, email, fullName: `${firstName} ${lastName}` };
  });
  const champion = people[0];

  const city = faker.location.city();
  const company = {
    id: companyId,
    object_id: objectId("companies"),
    created_at: created,
    web_url: webUrl("companies", companyId),
    values: values({
      name: [text(name, created)],
      domains: [value("domain", { domain: companyDomain, root_domain: companyDomain }, created)],
      categories: faker.helpers
        .arrayElements(titleOf("companies", "categories"), { min: 1, max: 2 })
        .map((title) => option("objects", "companies", "categories", title, created)),
      employee_range: [
        option(
          "objects",
          "companies",
          "employee_range",
          faker.helpers.arrayElement(titleOf("companies", "employee_range")),
          created,
        ),
      ],
      primary_location: [
        value(
          "location",
          {
            line_1: faker.location.streetAddress(),
            line_2: null,
            line_3: null,
            line_4: null,
            locality: city,
            region: faker.location.state(),
            postcode: faker.location.zipCode(),
            country_code: "US",
            latitude: String(faker.location.latitude()),
            longitude: String(faker.location.longitude()),
          },
          created,
        ),
      ],
      team: people.map(({ row }) => reference("people", row.id, created)),
    }),
    readAt,
  };

  const stage = faker.helpers.weightedArrayElement([
    { value: "Lead", weight: 3 },
    { value: "In Progress", weight: 4 },
    { value: "Won 🎉", weight: 2 },
    { value: "Lost", weight: 1 },
  ]);
  const dealId = id(0x12);
  const deal = {
    id: dealId,
    object_id: objectId("deals"),
    created_at: later(2),
    web_url: webUrl("deals", dealId),
    values: values({
      name: [
        text(
          `${name} ${faker.helpers.arrayElement(["pilot", "annual plan", "expansion"])}`,
          later(2),
        ),
      ],
      stage: [status("objects", "deals", "stage", stage, later(24))],
      owner: [
        value(
          "actor-reference",
          { referenced_actor_type: "workspace-member", referenced_actor_id: memberId(owner) },
          later(2),
        ),
      ],
      value: [
        value(
          "currency",
          { currency_code: "USD", currency_value: faker.number.int({ min: 20, max: 400 }) * 250 },
          later(2),
        ),
      ],
      associated_company: [reference("companies", companyId, later(2))],
      associated_people: [reference("people", champion.row.id, later(2))],
    }),
    readAt,
  };

  const won = stage === "Won 🎉";
  const workspaceRecordId = id(0x13);
  const userRecordId = id(0x14);
  const productId = faker.string.alphanumeric({ length: 10, casing: "lower" });
  const product = won
    ? {
        workspaces: [
          {
            id: workspaceRecordId,
            object_id: objectId("workspaces"),
            created_at: later(48),
            web_url: webUrl("workspaces", workspaceRecordId),
            values: values({
              workspace_id: [text(`ws_${productId}`, later(48))],
              name: [text(`${name} workspace`, later(48))],
              company: [reference("companies", companyId, later(48))],
            }),
            readAt,
          },
        ],
        users: [
          {
            id: userRecordId,
            object_id: objectId("users"),
            created_at: later(48),
            web_url: webUrl("users", userRecordId),
            values: values({
              user_id: [text(`usr_${productId}`, later(48))],
              primary_email_address: [
                value(
                  "email-address",
                  { original_email_address: champion.email, email_address: champion.email },
                  later(48),
                ),
              ],
              person: [reference("people", champion.row.id, later(48))],
              workspace: [reference("workspaces", workspaceRecordId, later(48))],
            }),
            readAt,
          },
        ],
        custom_object_records: [
          {
            id: id(0x15),
            object_id: objectId("projects"),
            object: "projects",
            created_at: later(50),
            web_url: webUrl("projects", id(0x15)),
            values: values({
              name: [text(`${name} onboarding`, later(50))],
              phase: [
                option(
                  "objects",
                  "projects",
                  "phase",
                  faker.helpers.arrayElement(titleOf("projects", "phase")),
                  later(50),
                ),
              ],
              company: [reference("companies", companyId, later(50))],
            }),
            readAt,
          },
        ],
      }
    : { workspaces: [], users: [], custom_object_records: [] };

  const entryId = id(0x16);
  const list_entries = won
    ? [
        {
          id: entryId,
          list_id: listId,
          parent_record_id: companyId,
          parent_object: "companies",
          created_at: later(49),
          entry_values: values({
            stage: [
              status(
                "lists",
                "key_accounts",
                "stage",
                faker.helpers.arrayElement(titleOf("key_accounts", "stage")),
                later(49),
              ),
            ],
            priority: [
              option(
                "lists",
                "key_accounts",
                "priority",
                faker.helpers.arrayElement(titleOf("key_accounts", "priority")),
                later(49),
              ),
            ],
          }),
          readAt,
        },
      ]
    : [];

  const callAt = later(20);
  const meetingId = id(0x17);
  const meetingStart = later(30);
  const meetingEnd = new Date(meetingStart.getTime() + 30 * 60 * 1000);
  const recorded = meetingEnd <= now && faker.datatype.boolean({ probability: 0.6 });
  const host = `${members[owner][0]} ${members[owner][1]}`;

  return {
    companies: [company],
    people: people.map(({ row }) => row),
    deals: [deal],
    ...product,
    list_entries,
    activity_records: [
      {
        id: id(0x18),
        activity_id: activityId,
        created_at: callAt,
        values: values({
          title: [
            text(
              faker.helpers.arrayElement(["Intro call", "Pricing follow-up", "Check-in"]),
              callAt,
            ),
          ],
          direction: [
            option(
              "activities",
              "phone_calls",
              "direction",
              faker.helpers.arrayElement(["Inbound", "Outbound"]),
              callAt,
            ),
          ],
          timestamp: [value("timestamp", { value: callAt.toISOString() }, callAt)],
          participants: [reference("people", champion.row.id, callAt)],
          linked_records: [reference("companies", companyId, callAt)],
        }),
        readAt,
      },
    ],
    notes: [
      {
        id: id(0x19),
        parent_object: "companies",
        parent_record_id: companyId,
        title: "Discovery notes",
        meeting_id: null,
        content_plaintext: `Talked to ${champion.fullName}.\nThey want weekly reports.`,
        content_markdown: `Talked to **${champion.fullName}**.\n- They want weekly reports.`,
        tags: [{ type: "workspace-member", workspace_member_id: memberId(owner) }],
        created_by_actor: memberActor(owner),
        created_at: later(3),
        readAt,
      },
    ],
    tasks: [
      {
        id: id(0x1a),
        content_plaintext: `Send the proposal to ${champion.fullName}`,
        deadline_at: later(24 * 7),
        is_completed: stage !== "Lead",
        completed_at: stage === "Lead" ? null : later(24 * 5),
        linked_records: [{ target_object_id: objectId("deals"), target_record_id: dealId }],
        assignees: [
          { referenced_actor_type: "workspace-member", referenced_actor_id: memberId(owner) },
        ],
        created_by_actor: memberActor(owner),
        created_at: later(3),
        readAt,
      },
    ],
    comments: [
      {
        id: id(0x1b),
        thread_id: id(0x1b),
        content_plaintext: faker.helpers.arrayElement([
          "Legal signed off on the DPA.",
          "They asked for a security review.",
          "Budget is approved for next quarter.",
        ]),
        entry: null,
        record: { record_id: companyId, object_id: objectId("companies") },
        resolved_at: null,
        resolved_by: null,
        author: memberActor(owner),
        created_at: later(5),
        readAt,
      },
    ],
    meetings: [
      {
        id: meetingId,
        title: `${name} demo`,
        description: "Walk through the product and next steps.",
        is_all_day: false,
        start: { datetime: meetingStart.toISOString(), timezone: "America/New_York" },
        end: { datetime: meetingEnd.toISOString(), timezone: "America/New_York" },
        participants: [
          { status: "accepted", is_organizer: true, email_address: memberEmail(owner), name: host },
          {
            status: "accepted",
            is_organizer: false,
            email_address: champion.email,
            name: champion.fullName,
          },
        ],
        linked_records: [
          { object_slug: "companies", object_id: objectId("companies"), record_id: companyId },
        ],
        created_by_actor: memberActor(owner),
        created_at: later(4),
        readAt,
      },
    ],
    call_recordings: recorded
      ? [
          {
            id: id(0x1c),
            meeting_id: meetingId,
            status: "completed",
            web_url: `https://app.attio.com/northwind/calls/${meetingId}/${id(0x1c)}`,
            video_url: null,
            transcript: {
              segments: [
                {
                  speech: "Thanks for joining.",
                  start_time: 0.5,
                  end_time: 1.9,
                  speaker: { name: host },
                },
                {
                  speech: "Happy to be here. Can we see the reports?",
                  start_time: 2.1,
                  end_time: 4.8,
                  speaker: { name: champion.fullName },
                },
              ],
              raw_transcript: `[00:00:00] ${host}: Thanks for joining.\n[00:00:02] ${champion.fullName}: Happy to be here. Can we see the reports?\n`,
            },
            created_by_actor: memberActor(owner),
            created_at: meetingEnd,
            readAt,
          },
        ]
      : [],
  };
};
