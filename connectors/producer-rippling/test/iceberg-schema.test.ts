import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-rippling Iceberg schemas", () => {
  it.effect("compiles every table with its key", () =>
    Effect.gen(function* () {
      const keys = yield* Effect.forEach(Object.entries(tableSchemas), ([name, schema]) =>
        compile(name, schema).pipe(
          Effect.map(({ schema }) =>
            schema.fields
              .filter((field) => schema["identifier-field-ids"]?.includes(field.id))
              .map((field) => `${name}.${field.name}`),
          ),
        ),
      );

      expect(keys.flat()).toMatchInlineSnapshot(`
        [
          "companies.id",
          "legal_entities.id",
          "company_legal_entities.id",
          "company_legal_entity_workers.id",
          "departments.id",
          "teams.id",
          "titles.id",
          "levels.id",
          "tracks.id",
          "job_functions.id",
          "employment_types.id",
          "work_locations.id",
          "custom_fields.id",
          "business_partners.id",
          "business_partner_groups.id",
          "business_structure_paths.id",
          "job_dimensions.id",
          "job_codes.id",
          "job_pay_rate_exceptions.id",
          "location_factors.id",
          "supergroups.id",
          "supergroup_members.key",
          "workers.id",
          "users.id",
          "compensations.id",
          "compensation_bands_details.id",
          "job_assignments.id",
          "scheduled_job_assignments.id",
          "worker_time_splits.id",
          "job_assignment_change_logs.key",
          "job_code_change_logs.key",
          "job_pay_rate_exception_change_logs.key",
          "headcount_positions.id",
          "headcount_priorities.id",
          "job_requisitions.id",
          "candidates.id",
          "candidate_applications.id",
          "leave_types.id",
          "leave_requests.id",
          "leave_balances.id",
          "leave_accruals.id",
          "break_policies.id",
          "break_types.id",
          "schedules.id",
          "shift_inputs.id",
          "kiosk_badges.id",
          "time_cards.id",
          "shift_assignments.id",
          "unassigned_shifts.id",
          "time_entries.id",
          "devices.id",
          "device_orders.id",
          "software_deployments.id",
          "app_users.id",
          "activity_log.id",
          "bills.id",
          "card_transactions.id",
          "reimbursements.id",
          "finance_categories.id",
          "finance_vendors.id",
          "custom_objects.id",
          "object_categories.id",
          "custom_object_fields.key",
          "custom_object_records.key",
        ]
      `);
    }),
  );
});
