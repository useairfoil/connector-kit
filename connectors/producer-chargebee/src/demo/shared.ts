import type { Demo } from "@useairfoil/connector-kit";

const day = 24 * 60 * 60 * 1000;

export const clock = ({ now }: Demo.DemoContext) => ({
  /** Chargebee times are whole seconds. */
  daysAgo: (days: number) => new Date(Math.floor((now.getTime() - days * day) / 1000) * 1000),
  addDays: (date: Date, days: number) => new Date(date.getTime() + days * day),
});

export const businessEntityId = "northwind-us";
export const familyId = "northwind-cloud";

// [item ID, name, monthly price in cents]
export const plans = [
  ["starter", "Starter", 2900],
  ["growth", "Growth", 9900],
  ["scale", "Scale", 29900],
] as const;

export const seatsAddon = "extra-seats";
export const seatPrice = 1500;
export const apiCallsAddon = "api-calls";
/** Cents per 1,000 calls. */
export const apiCallsPrice = 50;
export const onboardingCharge = "onboarding";
export const onboardingPrice = 49900;

/** Item price IDs follow Chargebee's default `<item>-<currency>-<period>`. */
export const priceId = (item: string, period: "Monthly" | "Yearly" = "Monthly") =>
  `${item}-USD-${period}`;

export const features = [
  ["dashboards", "Dashboards", "quantity"],
  ["sso", "Single sign-on", "switch"],
] as const;

export const coupons = [
  ["WELCOME20", "Welcome 20% off", 20],
  ["ANNUAL15", "Annual plan 15% off", 15],
] as const;

export const couponSetId = "partner-codes";
export const couponCodes = ["PARTNER-7Q2K", "PARTNER-M4XD", "PARTNER-ZR8T"] as const;
