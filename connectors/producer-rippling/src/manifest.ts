import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";

export const RipplingConfigDef = Manifest.defineConfig({
  apiToken: Manifest.secret({
    runtimeKey: "RIPPLING_API_TOKEN",
    description: "Rippling API token with read scopes, from Developer > API credentials.",
  }),
});

export type RipplingConfig = Manifest.ConfigValuesOf<typeof RipplingConfigDef>;

const resource = (name: string, capabilities: ReadonlyArray<"backfill" | "changes">) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const sorted = ["backfill", "changes"] as const;
const snapshot = ["changes"] as const;

export const manifest = Manifest.define({
  name: "producer-rippling",
  title: "Rippling",
  config: RipplingConfigDef.spec,
  resources: [
    resource("companies", snapshot),
    resource("legal_entities", snapshot),
    resource("company_legal_entities", snapshot),
    resource("company_legal_entity_workers", snapshot),
    resource("departments", snapshot),
    resource("teams", snapshot),
    resource("titles", snapshot),
    resource("levels", snapshot),
    resource("tracks", snapshot),
    resource("job_functions", snapshot),
    resource("employment_types", snapshot),
    resource("work_locations", snapshot),
    resource("custom_fields", snapshot),
    resource("business_partners", snapshot),
    resource("business_partner_groups", snapshot),
    resource("business_structure_paths", snapshot),
    resource("job_dimensions", snapshot),
    resource("job_codes", snapshot),
    resource("job_pay_rate_exceptions", snapshot),
    resource("location_factors", snapshot),
    resource("supergroups", snapshot),
    resource("supergroup_members", snapshot),
    resource("workers", sorted),
    resource("users", sorted),
    resource("compensations", sorted),
    resource("compensation_bands_details", sorted),
    resource("job_assignments", snapshot),
    resource("scheduled_job_assignments", snapshot),
    resource("worker_time_splits", snapshot),
    resource("job_assignment_change_logs", snapshot),
    resource("job_code_change_logs", snapshot),
    resource("job_pay_rate_exception_change_logs", snapshot),
    resource("headcount_positions", snapshot),
    resource("headcount_priorities", snapshot),
    resource("job_requisitions", sorted),
    resource("candidates", sorted),
    resource("candidate_applications", sorted),
    resource("leave_types", snapshot),
    resource("leave_requests", sorted),
    resource("leave_balances", sorted),
    resource("leave_accruals", sorted),
    resource("break_policies", snapshot),
    resource("break_types", snapshot),
    resource("schedules", snapshot),
    resource("shift_inputs", snapshot),
    resource("kiosk_badges", snapshot),
    resource("time_cards", sorted),
    resource("shift_assignments", sorted),
    resource("unassigned_shifts", sorted),
    resource("time_entries", sorted),
    resource("devices", sorted),
    resource("device_orders", sorted),
    resource("software_deployments", snapshot),
    resource("app_users", sorted),
    resource("activity_log", sorted),
    resource("bills", sorted),
    resource("card_transactions", sorted),
    resource("reimbursements", sorted),
    resource("finance_categories", snapshot),
    resource("finance_vendors", snapshot),
    resource("custom_objects", snapshot),
    resource("object_categories", snapshot),
    resource("custom_object_fields", snapshot),
    resource("custom_object_records", snapshot),
  ],
});
