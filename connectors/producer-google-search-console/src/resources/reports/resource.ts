import type { ConnectorError, Identified } from "@useairfoil/connector-kit";
import type { Effect, Schema } from "effect";

import type { SearchConsoleClientService } from "../../client/client";
import type { SearchConsoleConfig } from "../../manifest";
import type { ReportSpec } from "./spec";

import { reportBackfill, reportChanges, reportCheck } from "./sources";

export type ReportEntity<Row extends object> = {
  readonly name: string;
  readonly rowSchema: Schema.Decoder<Row> & Identified<"id">;
  readonly version: "version";
  readonly check: Effect.Effect<void, ConnectorError>;
  readonly backfill: ReturnType<typeof reportBackfill<Row>>;
  readonly changes: ReturnType<typeof reportChanges<Row>>;
};

export const reportEntity = <Row extends object>(
  client: SearchConsoleClientService,
  config: SearchConsoleConfig,
  spec: ReportSpec<Row>,
): ReportEntity<Row> => ({
  name: spec.name,
  rowSchema: spec.rowSchema,
  version: "version",
  check: reportCheck(client, config, spec),
  backfill: reportBackfill(client, config, spec),
  changes: reportChanges(client, config, spec),
});
