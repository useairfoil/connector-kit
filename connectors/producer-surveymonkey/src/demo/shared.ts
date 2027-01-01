import type { Demo } from "@useairfoil/connector-kit";

const minute = 60 * 1000;
const day = 24 * 60 * minute;

export const clock = ({ now }: Demo.DemoContext) => ({
  /** Survey times are whole minutes. */
  daysAgo: (days: number) => new Date(Math.floor((now.getTime() - days * day) / minute) * minute),
  addMinutes: (date: Date, minutes: number) =>
    new Date(Math.floor((date.getTime() + minutes * minute) / minute) * minute),
});

export const ownerId = "532397613";
export const groupId = "8810245";
export const workgroupId = "c7f4b6a2-3e1d-4b8a-9f2c-5d6e7a8b9c01";
export const contactListId = "288162284";
export const folders = [
  ["2526573", "Customer feedback"],
  ["2526574", "Events"],
  ["2526575", "Employee pulse"],
] as const;
export const members = [
  ["532397613", "Maya", "Okafor", "account_owner"],
  ["532397640", "Liam", "Chen", "admin"],
  ["532397655", "Sofia", "Ramos", "regular"],
  ["532397671", "Noah", "Becker", "regular"],
] as const;
/** Contact IDs, from the first. */
export const contactCount = 40;
export const contactId = (index: number) => String(8456160572 + index);
