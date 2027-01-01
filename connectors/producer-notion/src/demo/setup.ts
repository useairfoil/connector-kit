import type { Demo } from "@useairfoil/connector-kit";

/** A Notion-style UUID, unique for each kind and number. */
export const uuid = (kind: number, n: number) =>
  `${kind.toString(16).padStart(8, "0")}-4c1d-4e2a-9b3f-${n.toString(16).padStart(12, "0")}`;

export const people = [
  ["Maya Chen", "maya.chen"],
  ["Daniel Okafor", "daniel.okafor"],
  ["Sofia Rossi", "sofia.rossi"],
  ["Liam Walsh", "liam.walsh"],
  ["Priya Natarajan", "priya.natarajan"],
] as const;

export const userId = (n: number) => uuid(1, n % people.length);
export const botId = uuid(1, 100);
export const agentId = uuid(2, 1);

const emojis = ["shipit", "party-parrot", "acme-logo"];

/** The workspace: its members, the connection's bot, custom emojis and one agent. */
export const setupRows = ({ now }: Demo.DemoContext) => {
  const readAt = now;
  const created = new Date(now.getTime() - 300 * 86_400_000);
  return {
    users: [
      ...people.map(([name, handle], n) => ({
        id: userId(n),
        type: "person",
        name,
        avatar_url: `https://s3-us-west-2.amazonaws.com/public.notion-static.com/avatars/${handle}.png`,
        person: { email: `${handle}@acme.example`, email_verified: true },
        readAt,
      })),
      { id: botId, type: "bot", name: "Airfoil", avatar_url: null, person: null, readAt },
    ],
    custom_emojis: emojis.map((name, n) => ({
      id: uuid(3, n),
      name,
      url: `https://s3-us-west-2.amazonaws.com/public.notion-static.com/emojis/${name}.png`,
      readAt,
    })),
    agents: [
      {
        id: agentId,
        agent_type: "custom_agent",
        name: "Triage helper",
        description: "Sorts new tasks and asks for missing details.",
        instructions_page_id: null,
        icon: JSON.stringify({ type: "emoji", emoji: "🤖" }),
        model: JSON.stringify({ mode: "auto" }),
        connections: JSON.stringify([]),
        triggers: JSON.stringify([{ type: "page_added" }]),
        status: "active",
        pause_reason: null,
        created_by: { id: userId(0), type: "user" },
        agent_version: JSON.stringify({
          id: uuid(4, 1),
          number: 3,
          published_at: created.toISOString(),
        }),
        last_run_at: new Date(now.getTime() - 3_600_000).toISOString(),
        credit_limit: JSON.stringify(500),
        created_time: created,
        last_edited_time: created,
        readAt,
      },
    ],
  };
};
