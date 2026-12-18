import { Resource } from "@useairfoil/connector-kit";

import type { ChargebeeClientService } from "../client/client";

import { EventSchema } from "../schemas/events";
import { incremental } from "./shared";

export const makeEvents = (client: ChargebeeClientService) =>
  Resource.entity({
    name: "events",
    rowSchema: EventSchema,
    version: "occurred_at",
    ...incremental(
      { client, item: EventSchema, path: "/events", request: { key: "event" } },
      "occurred_at",
    ),
  });
