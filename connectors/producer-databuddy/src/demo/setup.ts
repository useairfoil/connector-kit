import type { Demo } from "@useairfoil/connector-kit";

import { clock, type SetupRows, websiteId } from "./shared";

export const setupRows = (context: Demo.DemoContext): SetupRows => ({
  websites: [
    {
      id: websiteId,
      version: context.now,
      name: "Acme",
      domain: "acme.example.com",
      is_public: false,
      created_at: clock(context).daysAgo(400),
    },
  ],
});
