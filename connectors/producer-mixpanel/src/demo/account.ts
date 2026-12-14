import type { Demo } from "@useairfoil/connector-kit";

import type { CohortMember } from "../schemas/cohorts";
import type { Event } from "../schemas/events";
import type { GroupProfile, UserProfile } from "../schemas/profiles";

import { toProperties } from "../schemas/shared";
import { cohorts, eventNames } from "./setup";

/** `data_group_id` of the demo `company_id` group key. */
export const companyGroupId = "-1405123841946871899";

const DAY = 86_400_000;

const places = [
  ["Berlin", "Berlin", "DE"],
  ["San Francisco", "California", "US"],
  ["London", "England", "GB"],
  ["Bengaluru", "Karnataka", "IN"],
  ["Toronto", "Ontario", "CA"],
] as const;

const browsers = [
  ["Chrome", "Mac OS X"],
  ["Chrome", "Windows"],
  ["Safari", "Mac OS X"],
  ["Firefox", "Linux"],
] as const;

const pages = ["/", "/pricing", "/docs", "/app/projects", "/app/settings"];

/** Mixpanel's `$last_seen` and `$created` format: UTC without a zone. */
const profileTime = (date: Date) => date.toISOString().slice(0, 19);

/**
 * One group is one customer company: its group profile, 2 to 5 users with
 * profiles, about 30 days of their events, and their cohorts.
 */
export const accountRows = (index: number, { faker, now }: Demo.DemoContext) => {
  const companyId = `company_${1_000 + index}`;
  const companyName = faker.company.name();
  const domain = `${faker.internet.domainWord()}.example`;
  const paid = index % 3 === 0;
  const [city, region, country] = places[index % places.length] ?? places[0];
  const signedUpAt = new Date(now.getTime() - faker.number.int({ min: 3, max: 28 }) * DAY);

  const events: Array<Event> = [];
  const users: Array<UserProfile> = [];
  const members: Array<CohortMember> = [];

  const userCount = faker.number.int({ min: 2, max: 5 });
  for (let user = 0; user < userCount; user++) {
    const firstName = faker.person.firstName();
    const lastName = faker.person.lastName();
    const email = `${firstName}.${lastName}@${domain}`.toLowerCase();
    const userId = `user_${index}_${user}`;
    const deviceId = faker.string.uuid();
    const [browser, os] = faker.helpers.arrayElement(browsers);
    const joinedAt = new Date(
      signedUpAt.getTime() + user * faker.number.int({ min: 1, max: 3 }) * DAY,
    );
    if (joinedAt > now) continue;

    const track = (event: string, time: Date, extra: Record<string, string | number> = {}) => {
      const processedAt = new Date(
        Math.min(time.getTime() + faker.number.int({ min: 200, max: 4_000 }), now.getTime()),
      );
      const insertId = faker.string.alphanumeric({ length: 36 });
      const url = `https://app.${domain.replace(".example", "")}.com${faker.helpers.arrayElement(pages)}`;
      const properties = {
        time: time.getTime(),
        distinct_id: userId,
        $insert_id: insertId,
        mp_processing_time_ms: processedAt.getTime(),
        $device_id: deviceId,
        $user_id: userId,
        $current_url: url,
        $city: city,
        $region: region,
        mp_country_code: country,
        $os: os,
        $browser: browser,
        mp_lib: "web",
        company_id: companyId,
        ...extra,
      };
      events.push({
        id: `${time.getTime()}:${insertId}:${event}`,
        event,
        time,
        distinct_id: userId,
        insert_id: insertId,
        processed_at: processedAt,
        device_id: deviceId,
        user_id: userId,
        current_url: url,
        city,
        region,
        country_code: country,
        os,
        browser,
        lib: "web",
        properties: toProperties(properties),
      });
    };

    track(user === 0 ? "Sign Up" : "Invite Teammate", joinedAt, { plan: "free" });
    let lastSeen = joinedAt;
    for (
      let at = joinedAt.getTime();
      at < now.getTime();
      at += faker.number.int({ min: 1, max: 3 }) * DAY
    ) {
      const time = new Date(at + faker.number.int({ min: 0, max: DAY / 2 }));
      if (time > now) break;
      const [name] = faker.helpers.arrayElement(eventNames.slice(0, 3));
      track(name, time);
      lastSeen = time;
    }
    if (paid && user === 0) track("Upgrade Plan", lastSeen, { plan: "team", seats: userCount });

    users.push({
      distinct_id: userId,
      email,
      name: `${firstName} ${lastName}`,
      created: profileTime(joinedAt),
      last_seen: profileTime(lastSeen),
      properties: toProperties({
        $email: email,
        $name: `${firstName} ${lastName}`,
        $created: profileTime(joinedAt),
        $last_seen: profileTime(lastSeen),
        $city: city,
        $region: region,
        $country_code: country,
        company_id: companyId,
        plan: paid ? "team" : "free",
      }),
      readAt: now,
    });

    const matches = [
      now.getTime() - lastSeen.getTime() < 7 * DAY,
      paid,
      now.getTime() - joinedAt.getTime() < 14 * DAY,
    ];
    cohorts.forEach((cohort, position) => {
      if (matches[position]) {
        members.push({
          id: `${cohort.id}:${userId}`,
          cohort_id: cohort.id,
          distinct_id: userId,
          readAt: now,
        });
      }
    });
  }

  const company: GroupProfile = {
    id: `${companyGroupId}:${companyId}`,
    data_group_id: companyGroupId,
    group_id: companyId,
    email: null,
    name: companyName,
    created: profileTime(signedUpAt),
    last_seen: profileTime(signedUpAt),
    properties: toProperties({
      $name: companyName,
      $created: profileTime(signedUpAt),
      $last_seen: profileTime(signedUpAt),
      domain,
      plan: paid ? "team" : "free",
      seats: users.length,
    }),
    readAt: now,
  };

  return {
    events,
    user_profiles: users,
    group_profiles: [company],
    cohort_members: members,
  };
};
