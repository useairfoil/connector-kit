import type { Demo } from "@useairfoil/connector-kit";

import type { Color } from "../schemas/colors";
import type { Setting } from "../schemas/settings";

// Google's palette, read from `colors.get`. It is the same for every account.
const calendarColors = [
  "#ac725e",
  "#d06b64",
  "#f83a22",
  "#fa573c",
  "#ff7537",
  "#ffad46",
  "#42d692",
  "#16a765",
  "#7bd148",
  "#b3dc6c",
  "#fbe983",
  "#fad165",
  "#92e1c0",
  "#9fe1e7",
  "#9fc6e7",
  "#4986e7",
  "#9a9cff",
  "#b99aff",
  "#c2c2c2",
  "#cabdbf",
  "#cca6ac",
  "#f691b2",
  "#cd74e6",
  "#a47ae2",
];

const eventColors = [
  "#a4bdfc",
  "#7ae7bf",
  "#dbadff",
  "#ff887c",
  "#fbd75b",
  "#ffb878",
  "#46d6db",
  "#e1e1e1",
  "#5484ed",
  "#51b749",
  "#dc2127",
];

const settings = {
  autoAddHangouts: "true",
  dateFieldOrder: "DMY",
  defaultEventLength: "30",
  format24HourTime: "true",
  hideInvitations: "false",
  hideInvitationsSetting: "UNKNOWN_SENDERS",
  hideWeekends: "false",
  locale: "en_GB",
  remindOnRespondedEventsOnly: "false",
  showDeclinedEvents: "true",
  timezone: "Europe/Berlin",
  useKeyboardShortcuts: "true",
  weekStart: "1",
};

export const setupRows = ({ now }: Demo.DemoContext) => ({
  settings: Object.entries(settings).map(([id, value]): Setting => ({ id, value, readAt: now })),
  colors: (
    [
      ["calendar", calendarColors],
      ["event", eventColors],
    ] as const
  ).flatMap(([kind, colors]) =>
    colors.map(
      (background, index): Color => ({
        id: `${kind}:${index + 1}`,
        kind,
        colorId: `${index + 1}`,
        background,
        foreground: "#1d1d1d",
        readAt: now,
      }),
    ),
  ),
});
