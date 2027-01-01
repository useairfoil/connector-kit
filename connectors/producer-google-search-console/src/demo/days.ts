import type { Demo } from "@useairfoil/connector-kit";

import { DateTime } from "effect";

import {
  appearances,
  countries,
  day,
  devices,
  finalLagDays,
  origin,
  pages,
  queries,
  type Rows,
  searchTypes,
  siteUrl,
  split,
} from "./shared";

/** One group is one final day of every report, counting back from 3 days ago. */
export const dayRows = (index: number, { faker, now }: Demo.DemoContext): Rows => {
  const date = DateTime.formatIsoDateUtc(
    DateTime.fromDateUnsafe(new Date(now.getTime() - (index + finalLagDays) * day)),
  );
  const base = { version: now, site_url: siteUrl, date };

  const weekday = new Date(`${date}T00:00:00Z`).getUTCDay();
  const weekend = weekday === 0 || weekday === 6 ? 0.7 : 1;
  const growth = Math.max(0.5, 1 - index / 800);

  const metrics = (clicks: number, ctr: number, position: number | undefined) => {
    const impressions = Math.max(clicks, Math.round(clicks / ctr));
    const jitter = faker.number.float({ min: 0.9, max: 1.1 });
    return {
      clicks: BigInt(clicks),
      impressions: BigInt(impressions),
      ctr: impressions === 0 ? 0 : clicks / impressions,
      ...(position === undefined ? {} : { position: Math.round(position * jitter * 10) / 10 }),
    };
  };

  const rows: Rows = { site_totals: [], pages: [], queries: [], search_appearance: [] };

  for (const [type, weekdayClicks, ctr] of searchTypes) {
    const total = Math.round(
      weekdayClicks * weekend * growth * faker.number.float({ min: 0.85, max: 1.15 }),
    );
    const id = (...dimensions: ReadonlyArray<string | undefined>) =>
      JSON.stringify([siteUrl, date, type, ...dimensions.filter((value) => value !== undefined)]);
    const byDevice = split(
      total,
      devices.map((device) => device[1]),
    );
    // Discover has no device split, no queries, and no position.
    const splits =
      type === "discover"
        ? [{ device: undefined, deviceClicks: total, position: undefined }]
        : devices.map(([device, , position], d) => ({
            device,
            deviceClicks: byDevice[d] ?? 0,
            position,
          }));

    for (const { device, deviceClicks, position } of splits) {
      const byCountry = split(
        deviceClicks,
        countries.map((country) => country[1]),
      );
      countries.forEach(([country], c) => {
        rows.site_totals.push({
          id: id(country, device),
          ...base,
          search_type: type,
          country,
          device,
          ...metrics(byCountry[c] ?? 0, ctr, position),
        });
      });

      const byPage = split(
        deviceClicks,
        pages.map((page) => page[1]),
      );
      pages.forEach(([path], p) => {
        const page = `${origin}${path}`;
        rows.pages.push({
          id: id(page, device),
          ...base,
          search_type: type,
          page,
          device,
          ...metrics(byPage[p] ?? 0, ctr, position),
        });
      });

      // Rare queries are left out, so these add up to less.
      if (device === undefined || position === undefined) continue;
      const byQuery = split(
        Math.round(deviceClicks * 0.8),
        queries.map((query) => query[2]),
      );
      queries.forEach(([query, path, , queryPosition], q) => {
        const page = `${origin}${path}`;
        const byTopCountry = split(byQuery[q] ?? 0, [52, 13, 10]);
        countries.slice(0, 3).forEach(([country], c) => {
          rows.queries.push({
            id: id(query, page, country, device),
            ...base,
            search_type: type,
            query,
            page,
            country,
            device,
            ...metrics(byTopCountry[c] ?? 0, ctr, (queryPosition * position) / 9),
          });
        });
      });
    }

    if (type !== "web") continue;
    for (const [appearance, share] of appearances) {
      rows.search_appearance.push({
        id: id(appearance),
        ...base,
        search_type: type,
        search_appearance: appearance,
        ...metrics(Math.round((total * share) / 100), ctr * 1.3, 6.2),
      });
    }
  }

  return rows;
};
