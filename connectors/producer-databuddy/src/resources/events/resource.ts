import type { ConnectorError, Identified } from "@useairfoil/connector-kit";
import type { Effect, Schema } from "effect";

import type { DatabuddyClientService } from "../../client/client";
import type { DatabuddyConfig } from "../../manifest";
import type { EventRow, EventSpec } from "./spec";

import { eventBackfill, eventChanges, eventCheck } from "./sources";

export type EventEntity<Row extends EventRow> = {
  readonly name: string;
  readonly rowSchema: Schema.Decoder<Row> & Identified<"id">;
  readonly version: "version";
  readonly check: Effect.Effect<void, ConnectorError>;
  readonly backfill: ReturnType<typeof eventBackfill<Row>>;
  readonly changes: ReturnType<typeof eventChanges<Row>>;
};

export const eventEntity = <Row extends EventRow>(
  client: DatabuddyClientService,
  config: DatabuddyConfig,
  spec: EventSpec<Row>,
): EventEntity<Row> => ({
  name: spec.name,
  rowSchema: spec.rowSchema,
  version: "version",
  check: eventCheck(client, spec),
  backfill: eventBackfill(client, config, spec),
  changes: eventChanges(client, config, spec),
});
