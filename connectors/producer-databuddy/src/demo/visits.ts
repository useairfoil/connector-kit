import type { Demo } from "@useairfoil/connector-kit";

import {
  clock,
  devices,
  externalLinks,
  pages,
  places,
  rowId,
  type Rows,
  sources,
  visitSpacing,
  websiteId,
} from "./shared";

const pick = <A>(
  faker: Demo.DemoContext["faker"],
  items: ReadonlyArray<A>,
  weight: (item: A) => number,
): A =>
  faker.helpers.weightedArrayElement(items.map((item) => ({ value: item, weight: weight(item) })));

/**
 * One group is one visit: its page views, engagement and Web Vitals for each,
 * and sometimes a custom event, an error, and a click on an outside link.
 */
export const visitRows = (index: number, context: Demo.DemoContext): Rows => {
  const { faker } = context;
  const { minutesAgo } = clock(context);
  let row = 0;
  const id = () => rowId(index, row++);

  const start = minutesAgo(index * visitSpacing + 15 + faker.number.int({ min: 0, max: 5 }));
  const anonymous_id = `anon_${faker.string.uuid()}`;
  const session_id = `sess_${faker.string.uuid()}`;
  const identified = faker.datatype.boolean({ probability: 0.3 });
  const profile_id = identified ? `user_${faker.number.int({ min: 1, max: 400 })}` : null;
  const groups: ReadonlyMap<string, string> = identified
    ? new Map([["company", `org_${faker.number.int({ min: 1, max: 60 })}`]])
    : new Map();
  const [device_type, browser_name, os_name] = pick(faker, devices, (device) => device[3]);
  const [country, region, city] = faker.helpers.arrayElement(places);
  const [referrer, utm_source, utm_medium] = pick(faker, sources, (source) => source[3]);
  const visitor = { website_id: websiteId, anonymous_id, session_id };

  const entry = pick(faker, pages, (page) => page[1])[0];
  const paths = [
    entry,
    ...faker.helpers.arrayElements(
      pages.map(([path]) => path).filter((path) => path !== entry),
      { min: 0, max: 3 },
    ),
  ];

  const rows: Rows = {
    events: [],
    custom_events: [],
    engagement: [],
    errors: [],
    web_vitals: [],
    outgoing_links: [],
  };

  let at = start.getTime();
  paths.forEach((path, page) => {
    const viewed = new Date(at);
    const timeOnPage = faker.number.int({ min: 4, max: 140 });
    const activeTime = Math.round(timeOnPage * faker.number.float({ min: 0.4, max: 1 }));
    const scroll = faker.number.int({ min: 10, max: 100 });
    const clicks = faker.number.int({ min: 0, max: 12 });
    const deadClick = faker.datatype.boolean({ probability: 0.06 });

    rows.events.push({
      id: id(),
      version: viewed,
      ...visitor,
      event_name: "screen_view",
      profile_id,
      path: `https://acme.example.com${path}`,
      referrer: page === 0 ? referrer : `https://acme.example.com${paths[page - 1]}`,
      browser_name,
      os_name,
      device_type,
      country,
      region,
      city,
      utm_source: page === 0 ? utm_source : null,
      utm_medium: page === 0 ? utm_medium : null,
      utm_campaign: page === 0 && utm_source === "newsletter" ? "monthly-update" : null,
      utm_term: null,
      utm_content: null,
      time_on_page: timeOnPage,
      scroll_depth: scroll,
      property_keys: [],
      groups,
    });

    rows.engagement.push({
      id: id(),
      version: new Date(at + timeOnPage * 1000),
      ...visitor,
      path,
      device_type,
      browser_name,
      country,
      page_index: page + 1,
      exit_type: page === paths.length - 1 ? "unload" : "spa",
      time_on_page: timeOnPage,
      active_time: activeTime,
      time_to_first_interaction: faker.number.int({ min: 300, max: 6000 }),
      max_scroll_depth: scroll,
      scroll_count: faker.number.int({ min: 0, max: 30 }),
      click_count: clicks,
      key_count: path === "/docs" ? faker.number.int({ min: 0, max: 20 }) : 0,
      interaction_count: clicks + faker.number.int({ min: 1, max: 40 }),
      copy_count: path.startsWith("/docs") ? faker.number.int({ min: 0, max: 3 }) : 0,
      rage_click_count: 0,
      dead_click_count: deadClick ? 1 : 0,
      rage_click_target: "",
      dead_click_target: deadClick ? "button:unnamed in nav" : "",
      form_field_count: 0,
      form_submit_count: 0,
      last_form_field: "",
      form_abandoned: false,
      error_count: 0,
    });

    // Vitals are measured once per page load. Later pages are client-side routes.
    if (page === 0) {
      const lcp = faker.number.int({ min: 900, max: 4200 });
      const vitals = [
        ["TTFB", faker.number.int({ min: 80, max: 900 })],
        ["FCP", Math.round(lcp * 0.6)],
        ["LCP", lcp],
        ["CLS", Math.round(faker.number.float({ min: 0, max: 0.3 }) * 1000) / 1000],
        ["INP", faker.number.int({ min: 40, max: 600 })],
      ] as const;
      for (const [metric_name, metric_value] of vitals) {
        rows.web_vitals.push({
          id: id(),
          version: new Date(at + 1500),
          ...visitor,
          path,
          metric_name,
          metric_value,
        });
      }
    }

    at += timeOnPage * 1000;
  });

  const last = paths.at(-1) ?? entry;

  if (profile_id !== null && paths.includes("/pricing")) {
    rows.custom_events.push({
      id: id(),
      version: new Date(at - 2000),
      ...visitor,
      event_name: "plan_selected",
      profile_id,
      property_keys: ["plan", "interval"],
      flag_key: null,
      flag_variant: null,
      flag_value: null,
      groups,
    });
  }
  if (faker.datatype.boolean({ probability: 0.25 })) {
    const variant = faker.helpers.arrayElement(["control", "annual-first"]);
    rows.custom_events.push({
      id: id(),
      version: new Date(start.getTime() + 300),
      ...visitor,
      event_name: "$flag_evaluated",
      profile_id,
      property_keys: ["flag", "value", "variant"],
      flag_key: "pricing-layout",
      flag_variant: variant,
      flag_value: JSON.stringify(variant),
      groups,
    });
  }

  if (faker.datatype.boolean({ probability: 0.08 })) {
    rows.errors.push({
      id: id(),
      version: new Date(at - 5000),
      ...visitor,
      path: last,
      error_type: "TypeError",
      message: "Cannot read properties of undefined (reading 'map')",
      filename: "https://acme.example.com/_next/static/chunks/app/page-3f9a1c.js",
      lineno: 1,
      colno: faker.number.int({ min: 1000, max: 40_000 }),
      stack:
        "TypeError: Cannot read properties of undefined (reading 'map')\n    at ChangelogList (https://acme.example.com/_next/static/chunks/app/page-3f9a1c.js:1:18234)",
    });
  }

  if (faker.datatype.boolean({ probability: 0.15 })) {
    const [href, text] = faker.helpers.arrayElement(externalLinks);
    rows.outgoing_links.push({
      id: id(),
      version: new Date(at - 1000),
      ...visitor,
      href,
      text,
    });
  }

  return rows;
};
