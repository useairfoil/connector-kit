import type { Demo } from "@useairfoil/connector-kit";

import { Duration } from "effect";

import type { CustomEvent } from "../schemas/custom-events";
import type { Engagement } from "../schemas/engagement";
import type { ErrorRow } from "../schemas/errors";
import type { Event } from "../schemas/events";
import type { OutgoingLink } from "../schemas/outgoing-links";
import type { WebVital } from "../schemas/web-vitals";
import type { Website } from "../schemas/websites";

export const minute = Duration.toMillis(Duration.minutes(1));
export const websiteId = "6f1c2a9e-3b7d-4e58-9a0c-2d4f8b1e7c35";
// A visit starts about every 6 minutes, going back in time.
export const visitSpacing = 6;

export const clock = ({ now }: Demo.DemoContext) => ({
  minutesAgo: (minutes: number) => new Date(now.getTime() - minutes * minute),
  daysAgo: (days: number) => new Date(now.getTime() - days * 24 * 60 * minute),
});

/** Spreads the group index over 64 bits, so row IDs look like sipHash64 values. */
export const rowId = (index: number, row: number) =>
  String(((BigInt(index) * 1000n + BigInt(row) + 1n) * 0x9e3779b97f4a7c15n) % 2n ** 64n);

// [path, share of entries]
export const pages = [
  ["/", 40],
  ["/pricing", 18],
  ["/docs", 14],
  ["/docs/getting-started", 8],
  ["/blog/cookieless-analytics", 12],
  ["/changelog", 8],
] as const;

// [referrer, UTM source, UTM medium, share]. Empty is direct traffic.
export const sources = [
  ["", null, null, 35],
  ["https://www.google.com/", null, null, 30],
  ["https://news.ycombinator.com/", null, null, 8],
  ["https://t.co/", "twitter", "social", 7],
  ["https://www.bing.com/", null, null, 5],
  ["https://duckduckgo.com/", null, null, 5],
  ["", "newsletter", "email", 10],
] as const;

// [country, region, city]
export const places = [
  ["United States", "California", "San Francisco"],
  ["United States", "New York", "New York"],
  ["Germany", "Berlin", "Berlin"],
  ["United Kingdom", "England", "London"],
  ["India", "Karnataka", "Bengaluru"],
  ["Canada", "Ontario", "Toronto"],
] as const;

// [device type, browser, operating system, share]
export const devices = [
  ["desktop", "Chrome", "macOS", 34],
  ["desktop", "Chrome", "Windows", 20],
  ["desktop", "Firefox", "Linux", 6],
  ["desktop", "Safari", "macOS", 8],
  ["mobile", "Safari", "iOS", 18],
  ["mobile", "Chrome", "Android", 12],
  ["tablet", "Safari", "iOS", 2],
] as const;

// [href, link text]
export const externalLinks = [
  ["https://github.com/acme/acme-js", "GitHub"],
  ["https://discord.gg/acme", "Join our Discord"],
  ["https://x.com/acme", null],
] as const;

export type SetupRows = {
  readonly websites: Array<Website>;
};

export type Rows = {
  readonly events: Array<Event>;
  readonly custom_events: Array<CustomEvent>;
  readonly engagement: Array<Engagement>;
  readonly errors: Array<ErrorRow>;
  readonly web_vitals: Array<WebVital>;
  readonly outgoing_links: Array<OutgoingLink>;
};
