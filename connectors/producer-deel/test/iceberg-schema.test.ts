import { describe, expect, it } from "@effect/vitest";
import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Effect } from "effect";

import { tableSchemas } from "../src/tables";

const compile = (name: string, schema: (typeof tableSchemas)[string]) =>
  Iceberg.makeCreateTableRequest(schema, { name, location: `s3://warehouse/${name}` });

describe("producer-deel Iceberg schemas", () => {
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
          "organizations.id",
          "legal_entities.id",
          "teams.id",
          "departments.id",
          "groups.id",
          "managers.id",
          "organization_structures.id",
          "contract_custom_fields.id",
          "people_custom_fields.id",
          "organization_tasks.id",
          "roles.id",
          "working_locations.id",
          "worker_relation_types.id",
          "contracts.id",
          "people.id",
          "onboarding_tracker.unique_id",
          "offboarding_tracker.unique_id",
          "time_offs.id",
          "time_off_policies.id",
          "time_off_policy_assignments.key",
          "timesheets.id",
          "time_tracking_shifts.external_id",
          "time_tracking_shift_rates.external_id",
          "invoices.id",
          "deel_invoices.id",
          "payments.id",
          "refund_statements.id",
          "invoice_adjustments.id",
          "adjustment_categories.id",
          "contract_details.id",
          "contract_amendments.id",
          "eor_contract_amendments.id",
          "eor_contract_details.id",
          "eor_contract_offboarding.id",
          "contract_adjustments.id",
          "contract_milestones.id",
          "contract_off_cycle_payments.id",
          "contract_payment_cycles.key",
          "contract_tasks.id",
          "contract_custom_field_values.key",
          "people_custom_field_values.key",
          "time_off_entitlements.id",
          "time_off_events.id",
          "gp_payslips.id",
          "legal_entity_cost_centers.id",
          "payroll_cycles.id",
          "payroll_reports.id",
          "payroll_gross_to_net.key",
          "payroll_groups.id",
          "payment_breakdowns.key",
          "refund_breakdowns.key",
          "ats_jobs.id",
          "ats_job_postings.id",
          "ats_applications.id",
          "ats_candidates.id",
          "ats_interviews.id",
          "ats_feedback.id",
          "ats_offers.id",
          "ats_openings.id",
          "ats_hiring_members.id",
          "ats_tags.id",
          "ats_job_boards.id",
          "ats_reasons.id",
          "ats_departments.id",
          "ats_locations.id",
          "ats_teams.id",
          "ats_employment_types.id",
          "ats_application_sources.id",
          "ats_interview_plan_stages.key",
          "vms_requisitions.id",
          "immigration_cases.id",
          "immigration_notes.id",
          "equity_awards.id",
          "equity_grants.id",
          "equity_exercises.id",
          "equity_expenses.id",
          "equity_amortizations.id",
          "equity_option_ledger.id",
          "equity_participants.id",
          "equity_valuations.id",
          "it_assets.id",
          "it_orders.id",
          "it_policies.id",
          "countries.code",
          "currencies.code",
          "job_titles.id",
          "seniorities.id",
          "contract_templates.id",
          "payment_policies.id",
          "contract_termination_reasons.id",
        ]
      `);
    }),
  );
});
