import type { Demo } from "@useairfoil/connector-kit";

import type { AgentSession } from "../schemas/agents";
import type { CohortMember } from "../schemas/cohorts";
import type { Event } from "../schemas/events";

import { cohortId, eventTypes, projectId } from "./setup";

const DAY = 86_400_000;

const places = [
  ["Berlin", "Berlin", "Germany"],
  ["San Francisco", "California", "United States"],
  ["London", "England", "United Kingdom"],
  ["Toronto", "Ontario", "Canada"],
] as const;

const browsers = [
  ["Chrome", "131"],
  ["Safari", "18.2"],
  ["Firefox", "133"],
] as const;

/**
 * One group is one customer company: 2 to 5 users, about 30 days of their
 * events, their cohort, and a few sessions with the company's support agent.
 */
export const accountRows = (index: number, { faker, now }: Demo.DemoContext) => {
  const company = faker.company.name();
  const plan = index % 3 === 0 ? "business" : "team";
  const [city, region, country] = places[index % places.length] ?? places[0];
  const events: Array<Event> = [];
  const sessions: Array<AgentSession> = [];
  const members: Array<CohortMember> = [];

  const userCount = faker.number.int({ min: 2, max: 5 });
  for (let user = 0; user < userCount; user++) {
    const userId = `user_${1_000 + index}_${user}`;
    const amplitudeId = BigInt(faker.number.int({ min: 1e11, max: 9e11 }));
    const deviceId = faker.string.uuid();
    const [browser, version] = faker.helpers.arrayElement(browsers);
    const joinedAt = new Date(now.getTime() - faker.number.int({ min: 2, max: 29 }) * DAY);
    let eventId = 0n;
    if (plan === "business") {
      members.push({
        id: `${cohortId}:${amplitudeId}`,
        cohort_id: cohortId,
        amplitude_id: amplitudeId,
        user_id: userId,
        readAt: now,
      });
    }

    const track = (eventType: string, time: Date, properties: Record<string, string> = {}) => {
      const uploaded = new Date(Math.min(time.getTime() + 1_500, now.getTime()));
      eventId += 1n;
      events.push({
        uuid: faker.string.uuid(),
        event_type: eventType,
        event_time: time,
        server_upload_time: uploaded,
        server_received_time: uploaded,
        client_event_time: time,
        client_upload_time: uploaded,
        processed_time: uploaded,
        insert_id: faker.string.uuid(),
        user_id: userId,
        device_id: deviceId,
        amplitude_id: amplitudeId,
        session_id: BigInt(time.getTime()),
        event_id: eventId,
        app: BigInt(projectId),
        platform: "Web",
        os_name: browser,
        os_version: version,
        device_type: "Mac",
        device_family: "Mac",
        device_brand: "Apple",
        device_manufacturer: "Apple",
        device_model: "Mac",
        device_carrier: null,
        country,
        region,
        city,
        dma: null,
        language: "English",
        location_lat: null,
        location_lng: null,
        ip_address: null,
        library: "amplitude-ts/2.11.8",
        version_name: null,
        start_version: null,
        paying: plan === "business" ? "true" : null,
        user_creation_time: joinedAt,
        amplitude_attribution_ids: null,
        event_properties: new Map(Object.entries(properties)),
        user_properties: new Map([
          ["gp:company", company],
          ["gp:role", user === 0 ? "admin" : "member"],
        ]),
        group_properties: new Map([["[company] plan", plan]]),
        groups: new Map([["company", JSON.stringify([company])]]),
      });
    };

    track("Sign Up", joinedAt);
    for (let day = joinedAt.getTime(); day < now.getTime(); day += DAY) {
      if (!faker.datatype.boolean({ probability: 0.6 })) continue;
      const time = new Date(day + faker.number.int({ min: 0, max: DAY - 1 }));
      if (time > now) break;
      track(eventTypes[0][0], time, {
        page_path: faker.helpers.arrayElement(["/", "/app", "/docs"]),
      });
      if (faker.datatype.boolean({ probability: 0.2 })) {
        track("Create Project", time, { template: faker.helpers.arrayElement(["blank", "web"]) });
      }
    }
    if (user === 0) {
      track("Invite Teammate", new Date(joinedAt.getTime() + 3_600_000));
      if (plan === "business") {
        track("Purchase", new Date(joinedAt.getTime() + DAY), { plan, price: "49" });
      }

      const start = new Date(now.getTime() - faker.number.int({ min: 1, max: 20 }) * DAY);
      const duration = faker.number.int({ min: 30_000, max: 600_000 });
      sessions.push({
        id: faker.string.uuid(),
        user_id: userId,
        agent_name: "support-bot",
        start_time: start,
        end_time: new Date(start.getTime() + duration),
        duration_ms: BigInt(duration),
        num_traces: BigInt(faker.number.int({ min: 1, max: 8 })),
        num_errors: 0n,
        models_used: ["claude-sonnet-5-5"],
        total_input_tokens: BigInt(faker.number.int({ min: 2_000, max: 40_000 })),
        total_output_tokens: BigInt(faker.number.int({ min: 300, max: 4_000 })),
        total_cost_usd: 0.04,
        status: "enriched",
        enrichment_status: "completed",
        last_message: "Thanks, the export works now.",
        metadata: JSON.stringify({ company }),
        human_review: null,
        readAt: now,
      });
    }
  }

  return { events, agent_sessions: sessions, cohort_members: members };
};
