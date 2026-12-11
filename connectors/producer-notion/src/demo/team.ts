import type { Demo } from "@useairfoil/connector-kit";

import { Array as Arr } from "effect";

import { agentId, botId, people, userId, uuid } from "./setup";

const statuses = ["Not started", "In progress", "Done"] as const;
const priorities = ["Low", "Medium", "High"] as const;
const tasks = [
  "Plan the Q3 launch",
  "Write the onboarding guide",
  "Fix the export button",
  "Review the pricing page",
  "Set up the support rotation",
  "Clean up old dashboards",
] as const;

const pick = <A>(list: ReadonlyArray<A>, index: number): A =>
  Arr.getUnsafe(list, index % list.length);

const text = (content: string) =>
  JSON.stringify([
    {
      type: "text",
      text: { content, link: null },
      annotations: {
        bold: false,
        italic: false,
        strikethrough: false,
        underline: false,
        code: false,
        color: "default",
      },
      plain_text: content,
      href: null,
    },
  ]);

const url = (title: string, id: string) =>
  `https://app.notion.com/p/${title.replaceAll(" ", "-")}-${id.replaceAll("-", "")}`;

/**
 * One group is one team space: a wiki page with a Tasks database, its views
 * and template, 6 task pages with blocks and comments, and an agent session.
 */
export const teamRows = (index: number, { faker, now }: Demo.DemoContext) => {
  const ago = (hours: number) => new Date(now.getTime() - hours * 3_600_000);
  const readAt = now;
  const team = faker.commerce.department();
  const created = ago(24 * (60 + (index % 300)));
  const edited = ago(index % 48);
  const owner = userId(index);
  const edits = {
    created_time: created,
    created_by_id: owner,
    last_edited_time: edited,
    last_edited_by_id: userId(index + 1),
  };

  const wikiId = uuid(14, index * 10);
  const databaseId = uuid(10, index);
  const sourceId = uuid(11, index);
  const wikiTitle = `${team} wiki`;
  const sourceParent = {
    type: "data_source_id",
    data_source_id: sourceId,
    database_id: databaseId,
  };

  const columns = {
    Name: { id: "title", name: "Name", type: "title", title: {} },
    Status: {
      id: "s%3Bq%3E",
      name: "Status",
      type: "status",
      status: { options: statuses.map((name) => ({ name })) },
    },
    Assignee: { id: "a%40Hk", name: "Assignee", type: "people", people: {} },
    Due: { id: "M%3BBw", name: "Due", type: "date", date: {} },
    Priority: {
      id: "p%5Dzx",
      name: "Priority",
      type: "select",
      select: { options: priorities.map((name) => ({ name })) },
    },
  };

  const taskPages = tasks.map((title, n) => {
    const id = uuid(14, index * 10 + n + 1);
    const status = pick(statuses, index + n);
    const due = ago(-24 * (n + 3))
      .toISOString()
      .slice(0, 10);
    return {
      id,
      title,
      row: {
        id,
        parent: sourceParent,
        url: url(title, id),
        public_url: null,
        icon: null,
        cover: null,
        is_locked: false,
        is_archived: false,
        ...edits,
        title,
        properties: new Map([
          ["Name", JSON.stringify({ id: "title", type: "title", title: JSON.parse(text(title)) })],
          [
            "Status",
            JSON.stringify({ id: columns.Status.id, type: "status", status: { name: status } }),
          ],
          [
            "Assignee",
            JSON.stringify({
              id: columns.Assignee.id,
              type: "people",
              people: [{ object: "user", id: userId(index + n) }],
            }),
          ],
          [
            "Due",
            JSON.stringify({ id: columns.Due.id, type: "date", date: { start: due, end: null } }),
          ],
          [
            "Priority",
            JSON.stringify({
              id: columns.Priority.id,
              type: "select",
              select: { name: pick(priorities, n) },
            }),
          ],
        ]),
        readAt,
        _af_deleted: false,
      },
    };
  });

  const block = (
    pageId: string,
    parentId: string,
    n: number,
    position: number,
    type: string,
    content: Record<string, unknown>,
    plain: string | null,
  ) => ({
    id: uuid(15, index * 100 + n),
    parent:
      parentId === pageId
        ? { type: "page_id", page_id: pageId }
        : { type: "block_id", block_id: parentId },
    type,
    has_children: false,
    ...edits,
    page_id: pageId,
    position,
    content: JSON.stringify(content),
    plain_text: plain,
    readAt,
  });

  const wikiIntro = `How the ${team} team plans and tracks its work.`;
  const wikiBlocks = [
    block(
      wikiId,
      wikiId,
      0,
      0,
      "heading_1",
      { rich_text: JSON.parse(text("About us")), color: "default" },
      "About us",
    ),
    block(
      wikiId,
      wikiId,
      1,
      1,
      "paragraph",
      { rich_text: JSON.parse(text(wikiIntro)), color: "default" },
      wikiIntro,
    ),
    block(
      wikiId,
      wikiId,
      2,
      2,
      "to_do",
      { rich_text: JSON.parse(text("Read the onboarding guide")), checked: true, color: "default" },
      "Read the onboarding guide",
    ),
    { ...block(wikiId, wikiId, 3, 3, "child_database", { title: "Tasks" }, null), id: databaseId },
  ];
  const taskBlocks = taskPages.flatMap(({ id, title }, n) => [
    block(
      id,
      id,
      10 + n * 2,
      0,
      "paragraph",
      { rich_text: JSON.parse(text(`Notes for: ${title}.`)), color: "default" },
      `Notes for: ${title}.`,
    ),
    block(
      id,
      id,
      11 + n * 2,
      1,
      "bulleted_list_item",
      { rich_text: JSON.parse(text("Agree on the owner")), color: "default" },
      "Agree on the owner",
    ),
  ]);

  const comment = (
    n: number,
    pageId: string,
    parent: { type: string; page_id?: string; block_id?: string },
    body: string,
  ) => ({
    id: uuid(16, index * 10 + n),
    parent,
    discussion_id: uuid(17, index * 10 + n),
    property_id: null,
    display_name: { type: "user", resolved_name: pick(people, index + n)[0] },
    created_time: ago(n + 2),
    last_edited_time: ago(n + 2),
    created_by_id: userId(index + n),
    page_id: pageId,
    rich_text: text(body),
    plain_text: body,
    attachments: null,
    readAt,
  });
  const firstTask = Arr.getUnsafe(taskPages, 0);
  const firstTaskBlock = Arr.getUnsafe(taskBlocks, 0);

  const sessionId = uuid(18, index);
  const sessionAt = ago(index % 24);

  return {
    databases: [
      {
        id: databaseId,
        parent: { type: "page_id", page_id: wikiId },
        title: "Tasks",
        description: `Work items for the ${team} team.`,
        data_source_ids: [sourceId],
        is_inline: true,
        is_locked: false,
        is_archived: false,
        database_type: null,
        icon: null,
        cover: null,
        url: url("Tasks", databaseId),
        public_url: null,
        created_time: created,
        last_edited_time: edited,
        _af_deleted: false,
        readAt,
      },
    ],
    data_sources: [
      {
        id: sourceId,
        parent: { type: "database_id", database_id: databaseId },
        title: "Tasks",
        description: "",
        properties: new Map(
          Object.entries(columns).map(([name, column]) => [name, JSON.stringify(column)]),
        ),
        database_type: null,
        icon: null,
        url: url("Tasks", sourceId),
        ...edits,
        _af_deleted: false,
        readAt,
      },
    ],
    views: (["table", "board", "calendar"] as const).map((type, n) => ({
      id: uuid(12, index * 3 + n),
      parent: { type: "database_id", database_id: databaseId },
      data_source_id: sourceId,
      dashboard_view_id: null,
      name: type === "table" ? "All tasks" : type === "board" ? "By status" : "Due dates",
      type,
      filter: null,
      sorts: JSON.stringify([{ property: "Due", direction: "ascending" }]),
      quick_filters: null,
      configuration: JSON.stringify(
        type === "board" ? { type, group_by: { property_id: columns.Status.id } } : { type },
      ),
      url: `${url("Tasks", databaseId)}?v=${uuid(12, index * 3 + n).replaceAll("-", "")}`,
      created_time: created,
      created_by_id: owner,
      last_edited_time: edited,
      last_edited_by_id: owner,
      readAt,
    })),
    data_source_templates: [
      {
        id: uuid(13, index),
        name: "Bug report",
        is_default: index % 2 === 0,
        data_source_id: sourceId,
        readAt,
      },
    ],
    pages: [
      {
        id: wikiId,
        parent: { type: "workspace" },
        url: url(wikiTitle, wikiId),
        public_url: null,
        icon: JSON.stringify({ type: "emoji", emoji: "📘" }),
        cover: null,
        is_locked: false,
        is_archived: false,
        ...edits,
        title: wikiTitle,
        properties: new Map([
          [
            "title",
            JSON.stringify({ id: "title", type: "title", title: JSON.parse(text(wikiTitle)) }),
          ],
        ]),
        readAt,
        _af_deleted: false,
      },
      ...taskPages.map(({ row }) => row),
    ],
    blocks: [...wikiBlocks, ...taskBlocks],
    comments: [
      comment(
        0,
        firstTask.id,
        { type: "page_id", page_id: firstTask.id },
        "Can we move this to next week?",
      ),
      comment(
        1,
        firstTask.id,
        { type: "block_id", block_id: firstTaskBlock.id },
        "Added the launch checklist here.",
      ),
    ],
    page_markdown: [
      {
        page_id: wikiId,
        markdown: `# About us\n\n${wikiIntro}\n\n- [x] Read the onboarding guide\n\n<database>Tasks</database>`,
        truncated: false,
        unknown_block_ids: [],
        readAt,
      },
      ...taskPages.map(({ id, title }) => ({
        page_id: id,
        markdown: `Notes for: ${title}.\n\n- Agree on the owner`,
        truncated: false,
        unknown_block_ids: [],
        readAt,
      })),
    ],
    agent_sessions: [
      {
        id: sessionId,
        agent_id: agentId,
        title: `Triage: ${firstTask.title}`,
        status: "completed",
        created_by: { id: botId, type: "bot" },
        trigger_type: "page_added",
        agent_version: null,
        models: JSON.stringify({ type: "auto" }),
        required_actions: null,
        error: null,
        type_labels: null,
        chat_user_emails: null,
        tool_types: ["notion"],
        tool_call_count: 1,
        credits_used: 0.4,
        runs_completed: 1,
        message_count: 2,
        created_at: sessionAt,
        updated_at: sessionAt,
      },
    ],
    agent_session_events: [
      ["user.message", `New task added: ${firstTask.title}`],
      ["agent.tool_use", null],
      ["agent.message", "Set the priority to High and asked the owner for a due date."],
    ].map(([type, message], n) => ({
      id: uuid(19, index * 3 + n),
      session_id: sessionId,
      sequence: n + 1,
      type: type ?? "agent.message",
      content: message == null ? null : JSON.stringify([{ type: "text", text: message }]),
      created_by: null,
      metadata: null,
      tool_name: type === "agent.tool_use" ? "update_page" : null,
      tool_use_id: null,
      is_error: null,
      status: null,
      required_actions: null,
      error: null,
      created_at: sessionAt,
    })),
  };
};
