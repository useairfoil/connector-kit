import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Optional, readAt, Timestamp } from "./shared";

export const EquityAwardFields = {
  id: field(Schema.String, "ID of the record."),
  row_hash: field(Schema.String, "Hash of the reported values on this record."),
  last_name: field(
    Schema.NullOr(Schema.String),
    "Employee last name, as reported by the ingested file.",
  ),
  plan_name: field(
    Schema.NullOr(Schema.String),
    "Equity plan name, as reported by the ingested file.",
  ),
  total_fmv: field(
    Schema.NullOr(Schema.Finite),
    "Total fair market value of the grant, as reported by the ingested file.",
  ),
  award_name: field(
    Schema.NullOr(Schema.String),
    "Award template name, as reported by the ingested file.",
  ),
  created_at: field(Timestamp, "Timestamp this record was first ingested."),
  first_name: field(
    Schema.NullOr(Schema.String),
    "Employee first name, as reported by the ingested file.",
  ),
  grant_date: field(Schema.String, "Date the grant was issued, as reported by the ingested file."),
  grant_name: field(Schema.String, "Grant name, as reported by the ingested file."),
  updated_at: field(Timestamp, "Timestamp this record was last upserted, for incremental sync."),
  grant_price: field(
    Schema.NullOr(Schema.Finite),
    "Strike/grant price per unit, as reported by the ingested file.",
  ),
  employee_type: field(Schema.NullOr(Schema.String), "Employee type."),
  grant_quantity: field(
    Schema.NullOr(Schema.Finite),
    "Number of shares/units granted, as reported by the ingested file.",
  ),
  source_file_id: field(
    Schema.String,
    "Identifier of the ingested Shareworks report file this record was last upserted from.",
  ),
  employee_number: field(
    Schema.String,
    "Shareworks employee number, as reported by the ingested file.",
  ),
  hris_profile_id: field(
    Schema.NullOr(Schema.Int),
    "Matched HRIS profile id, if employee_number could be resolved to one.",
  ),
  state_exemption: field(
    Schema.NullOr(Schema.String),
    "State exemption, as reported by the ingested file.",
  ),
  occurrence_index: field(
    Schema.Int,
    "Discriminates several records the source file reports for the same natural key.",
  ),
  federal_exemption: field(
    Schema.NullOr(Schema.String),
    "Federal exemption, as reported by the ingested file.",
  ),
  is_under_rule_701: field(
    Schema.NullOr(Schema.String),
    "Whether the grant is under Rule 701, as reported by the ingested file (verbatim text).",
  ),
  state_of_exemption: field(
    Schema.NullOr(Schema.String),
    "State of exemption, as reported by the ingested file.",
  ),
  vest_schedule_name: field(
    Schema.NullOr(Schema.String),
    "Vesting schedule name, as reported by the ingested file.",
  ),
  vesting_start_date: field(
    Schema.NullOr(Schema.String),
    "Vesting start date, as reported by the ingested file.",
  ),
  allow_early_exercise: field(
    Schema.NullOr(Schema.String),
    "Whether early exercise is allowed, as reported by the ingested file (verbatim text).",
  ),
  compensation_benefit: field(
    Schema.NullOr(Schema.Finite),
    "Compensation benefit amount, as reported by the ingested file.",
  ),
  last_seen_dataset_id: field(
    Schema.NullOr(Schema.String),
    "Identifier of the most recent ingested dataset in which this record still appeared.",
  ),
  state_exemption_date: field(
    Schema.NullOr(Schema.String),
    "State exemption date, as reported by the ingested file.",
  ),
  total_exercise_price: field(
    Schema.NullOr(Schema.Finite),
    "Total exercise price for the grant, as reported by the ingested file.",
  ),
  federal_exemption_date: field(
    Schema.NullOr(Schema.String),
    "Federal exemption date, as reported by the ingested file.",
  ),
  fmv_per_share_at_grant_date: field(
    Schema.NullOr(Schema.Finite),
    "Fair market value per share at grant date, as reported by the ingested file.",
  ),
};

export const EquityAwardSchema = Schema.Struct({ ...EquityAwardFields, readAt })
  .annotate({
    description: "Equity awards, from the plan files the organization loads into Deel.",
  })
  .pipe(Iceberg.identifier("id"));

export const EquityGrantFields = {
  id: field(Schema.String, "ID of the equity grant."),
  value: field(
    Optional(Schema.Finite),
    "Total grant value at the time of issuance, in grant currency.",
  ),
  source: field(Optional(Schema.String), "System of record the grant originated from."),
  quantity: field(Optional(Schema.Finite), "Total quantity granted."),
  tranches: field(Optional(Schema.Finite), "Number of vesting tranches."),
  grant_date: field(Optional(Schema.String), "Date the grant was issued."),
  grant_name: field(Optional(Schema.String), "Name of the grant."),
  tax_events: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          id: field(Optional(Schema.String), "ID of the tax event."),
          note: field(Optional(Schema.String), "Free-text note attached to the tax event."),
          email: field(Optional(Schema.String), "Worker's email address."),
          country: field(
            Optional(Schema.String),
            "ISO 3166-1 alpha-2 country code of the worker's employment country.",
          ),
          fx_rate: field(
            Optional(Schema.String),
            "Exchange rate used to convert local currency to payroll currency.",
          ),
          pic_url: field(Optional(Schema.String), "URL of the worker's profile picture."),
          grant_id: field(Optional(Schema.String), "ID of the associated grant."),
          tax_rate: field(Optional(Schema.String), "Tax rate applied to the benefit in kind."),
          unit_fmv: field(
            Optional(Schema.String),
            "Fair market value per unit at the time of the event.",
          ),
          last_name: field(Optional(Schema.String), "Worker's last name."),
          created_at: field(Optional(Timestamp), "Date and time the tax event was created."),
          event_date: field(Optional(Schema.String), "Date of the tax event."),
          first_name: field(Optional(Schema.String), "Worker's first name."),
          grant_date: field(Optional(Schema.String), "Date the associated grant was issued."),
          grant_type: field(
            Optional(Schema.String),
            "Equity instrument type of the associated grant.",
          ),
          sale_price: field(Optional(Schema.String), "Price at which the equity was sold."),
          updated_at: field(Optional(Timestamp), "Date and time the tax event was last updated."),
          archived_at: field(Optional(Timestamp), "Date and time the tax event was archived."),
          contract_id: field(
            Optional(Schema.String),
            "ID of the contract associated with the tax event.",
          ),
          external_id: field(
            Optional(Schema.String),
            "External system identifier for the worker, such as an ID from a cap-table provider.",
          ),
          gross_value: field(
            Optional(Schema.String),
            "Gross value of the equity event, calculated as unit FMV multiplied by quantity exercised or released.",
          ),
          is_archived: field(Optional(Schema.Boolean), "Whether the tax event has been archived."),
          middle_name: field(Optional(Schema.String), "Worker's middle name."),
          plan_currency: field(
            Optional(Schema.String),
            "Currency in which the equity plan was issued.",
          ),
          exercise_price: field(
            Optional(Schema.String),
            "Price at which the equity was exercised.",
          ),
          contract_status: field(
            Optional(Schema.String),
            "Lifecycle status of the associated worker contract.",
          ),
          hris_profile_id: field(Optional(Schema.String), "ID of the worker who holds the grant."),
          instrument_type: field(Optional(Schema.String), "Type of equity instrument."),
          organization_id: field(Optional(Schema.String), "ID of the organization."),
          settlement_date: field(
            Optional(Schema.String),
            "Date the equity event was settled (i.e.",
          ),
          created_by_email: field(
            Optional(Schema.String),
            "Email of the user who created the tax event.",
          ),
          payroll_currency: field(
            Optional(Schema.String),
            "Currency in which payroll is processed.",
          ),
          tax_jurisdiction: field(
            Optional(Schema.String),
            "ISO 3166-1 alpha-2 country code of the worker's contract jurisdiction at the time of the event.",
          ),
          transaction_fees: field(
            Optional(Schema.String),
            "Brokerage or transaction fees associated with the equity event, in plan currency.",
          ),
          organization_name: field(Optional(Schema.String), "Name of the organization."),
          grant_reference_id: field(
            Optional(Schema.Finite),
            "Human-readable reference number of the associated grant.",
          ),
          quantity_remaining: field(Optional(Schema.String), "Quantity of equity remaining."),
          verification_status: field(
            Optional(Schema.String),
            "Current verification status of the tax event (PENDING_VERIFICATION, VERIFIED, SENT_FOR_PROCESSING, PROCESSED, MISMATCH).",
          ),
          taxable_gain_or_loss: field(
            Optional(Schema.String),
            "Taxable gain or loss on the event, typically gross value minus the total exercise price.",
          ),
          total_exercise_price: field(
            Optional(Schema.String),
            "Total exercise price paid for the equity, calculated as exercise price per unit multiplied by quantity exercised.",
          ),
          total_taxes_withheld: field(
            Optional(Schema.String),
            "Total amount of income tax and social contributions withheld on behalf of the worker.",
          ),
          equity_service_status: field(
            Optional(Schema.String),
            "Equity service enrollment status for the worker (ONBOARDED, OFFBOARDED, NOT_ONBOARDED, NOT_ELIGIBLE, MORE_INFO_REQUIRED).",
          ),
          method_of_tax_coverage: field(
            Optional(Schema.String),
            "How the benefit-in-kind (BIK) tax on this equity event is collected.",
          ),
          sent_for_processing_at: field(
            Optional(Timestamp),
            "Date and time the event was sent for payroll processing.",
          ),
          actual_payroll_cycle_id: field(
            Optional(Schema.String),
            "ID of the actual payroll cycle.",
          ),
          supporting_documents_id: field(
            Optional(Schema.String),
            "ID of the supporting documents attached to the event.",
          ),
          actual_payroll_cycle_end: field(
            Optional(Schema.String),
            "End date of the actual payroll cycle.",
          ),
          contract_completion_date: field(
            Optional(Timestamp),
            "Completion date of the associated contract.",
          ),
          expected_payroll_cycle_id: field(
            Optional(Schema.String),
            "ID of the expected payroll cycle.",
          ),
          quantity_withheld_or_sold: field(
            Optional(Schema.String),
            "Quantity of equity withheld or sold.",
          ),
          actual_payroll_cycle_start: field(
            Optional(Schema.String),
            "Start date of the actual payroll cycle.",
          ),
          expected_payroll_cycle_end: field(
            Optional(Schema.String),
            "End date of the expected payroll cycle.",
          ),
          actual_payroll_cycle_cutoff: field(
            Optional(Timestamp),
            "Cutoff date of the actual payroll cycle.",
          ),
          withheld_tax_local_currency: field(
            Optional(Schema.String),
            "Income tax and social contributions withheld, expressed in the worker's local payroll currency.",
          ),
          expected_payroll_cycle_start: field(
            Optional(Schema.String),
            "Start date of the expected payroll cycle.",
          ),
          expected_payroll_cycle_cutoff: field(
            Optional(Timestamp),
            "Cutoff date of the expected payroll cycle.",
          ),
          benefit_in_kind_local_currency: field(
            Optional(Schema.String),
            "Benefit-in-kind (BIK) value reported to payroll, expressed in the worker's local payroll currency.",
          ),
          quantity_exercised_or_released: field(
            Optional(Schema.String),
            "Quantity of equity exercised or released.",
          ),
        }),
      ),
    ),
    "Tax events reported against this grant.",
  ),
  cliff_period: field(Optional(Schema.Finite), "Cliff period in months before any shares vest."),
  grant_status: field(
    Optional(Schema.String),
    "Lifecycle status of the grant: GRANTED, PENDING_APPROVAL, CANCELLED or EXPIRED.",
  ),
  hris_profile: field(
    Optional(
      Schema.Struct({
        id: field(Optional(Schema.String), "ID of the worker."),
        email: field(Optional(Schema.String), "Worker's email address."),
        pic_url: field(Optional(Schema.String), "URL of the worker's profile picture."),
        job_title: field(Optional(Schema.String), "Worker's job title."),
        last_name: field(Optional(Schema.String), "Worker's last name."),
        first_name: field(Optional(Schema.String), "Worker's first name."),
        hiring_type: field(Optional(Schema.String), "Worker's engagement type within Deel."),
        middle_name: field(Optional(Schema.String), "Worker's middle name."),
      }),
    ),
    "Profile information for the EOR worker who holds the grant.",
  ),
  reference_id: field(Optional(Schema.Finite), "Human-readable reference number of the grant."),
  vested_events: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          quantity: field(Optional(Schema.Finite), "Quantity that vested on this date."),
          vesting_date: field(Optional(Schema.String), "Date this tranche vested."),
        }),
      ),
    ),
    "Individual vesting events recorded for this grant.",
  ),
  exercise_price: field(
    Optional(Schema.Finite),
    "Per-unit price at which the option or warrant can be exercised, in exercise price currency.",
  ),
  grant_currency: field(Optional(Schema.String), "Currency of the grant value."),
  vesting_length: field(Optional(Schema.Finite), "Total vesting length in months."),
  vested_quantity: field(Optional(Schema.Finite), "Quantity vested so far."),
  fmv_when_granted: field(
    Optional(Schema.Finite),
    "Fair market value of the underlying instrument at grant time.",
  ),
  equity_grant_type: field(Optional(Schema.String), "Type of equity instrument granted."),
  option_expiration: field(Optional(Schema.String), "Date the option expires."),
  vesting_start_date: field(Optional(Schema.String), "Date vesting begins."),
  equity_grant_type_name: field(
    Optional(Schema.String),
    "Organization's custom label for the grant type.",
  ),
  exercise_price_currency: field(Optional(Schema.String), "Currency of the exercise price."),
  additional_grant_requirements_and_restrictions: field(
    Optional(Schema.String),
    "Free-text additional requirements or restrictions on the grant.",
  ),
};

export const EquityGrantSchema = Schema.Struct({ ...EquityGrantFields, readAt })
  .annotate({ description: "Equity grants of people, with vesting." })
  .pipe(Iceberg.identifier("id"));

export const EquityExerciseFields = {
  id: field(Schema.String, "ID of the exercise record."),
  currency: field(
    Optional(Schema.String),
    "ISO 4217 currency code for the monetary fields on this record.",
  ),
  plan_name: field(Optional(Schema.String), "Equity plan name, as reported by the ingested file."),
  grant_date: field(Optional(Schema.String), "Date the grant was issued."),
  grant_name: field(Optional(Schema.String), "Grant name, as reported by the ingested file."),
  grant_type: field(Optional(Schema.String), "Grant type."),
  updated_at: field(
    Optional(Timestamp),
    "Timestamp this record was last upserted, for incremental sync.",
  ),
  exercise_fmv: field(Optional(Schema.Finite), "Total fair market value of the exercised shares."),
  fmv_per_unit: field(Optional(Schema.Finite), "Fair market value per unit at exercise."),
  exercise_date: field(Optional(Schema.String), "Date the exercise took place."),
  exercise_gain: field(Optional(Schema.Finite), "Gain realized on exercise (FMV minus cost)."),
  exercise_price: field(Optional(Schema.Finite), "Strike/exercise price per unit."),
  cost_of_options: field(Optional(Schema.Finite), "Total cost paid to exercise the options."),
  employee_number: field(
    Optional(Schema.String),
    "Shareworks employee number, as reported by the ingested file.",
  ),
  hris_profile_id: field(
    Optional(Schema.Int),
    "Matched HRIS profile id, if employee_number could be resolved to one.",
  ),
  employee_grant_number: field(
    Optional(Schema.String),
    "Shareworks grant number for this employee.",
  ),
  shares_exercised_total: field(Optional(Schema.Finite), "Total number of shares exercised."),
  shares_exercised_vested: field(Optional(Schema.Finite), "Number of vested shares exercised."),
  shares_exercised_unvested: field(Optional(Schema.Finite), "Number of unvested shares exercised."),
};

export const EquityExerciseSchema = Schema.Struct({
  ...EquityExerciseFields,
  readAt,
})
  .annotate({ description: "Option exercises." })
  .pipe(Iceberg.identifier("id"));

export const EquityExpenseFields = {
  id: field(Schema.String, "ID of the record."),
  row_hash: field(Schema.String, "Hash of the reported values on this record."),
  plan_name: field(Schema.String, "Equity plan name, as reported by the ingested file."),
  award_type: field(Schema.String, "Award type."),
  created_at: field(Timestamp, "Timestamp this record was first ingested."),
  grant_date: field(Schema.String, "Date the grant was issued, as reported by the ingested file."),
  grant_name: field(Schema.String, "Grant name, as reported by the ingested file."),
  updated_at: field(Timestamp, "Timestamp this record was last upserted, for incremental sync."),
  base_shares: field(
    Schema.Finite,
    "Base share count for this grant, as reported by the ingested file.",
  ),
  grant_price: field(
    Schema.NullOr(Schema.Finite),
    "Strike/grant price per unit, as reported by the ingested file.",
  ),
  base_expense: field(
    Schema.NullOr(Schema.Finite),
    "Base expense amount, as reported by the ingested file.",
  ),
  factor_shares: field(
    Schema.NullOr(Schema.Finite),
    "Shares resulting from the performance factor, as reported by the ingested file.",
  ),
  source_file_id: field(
    Schema.String,
    "Identifier of the ingested Shareworks report file this record was last upserted from.",
  ),
  employee_number: field(
    Schema.String,
    "Shareworks employee number, as reported by the ingested file.",
  ),
  hris_profile_id: field(
    Schema.NullOr(Schema.Int),
    "Matched HRIS profile id, if employee_number could be resolved to one.",
  ),
  occurrence_index: field(
    Schema.Int,
    "Discriminates several records the source file reports for the same natural key.",
  ),
  valuation_status: field(Schema.NullOr(Schema.String), "Valuation status."),
  actual_forfeitures: field(
    Schema.Finite,
    "Actual forfeited share count, as reported by the ingested file.",
  ),
  fair_value_per_share: field(
    Schema.NullOr(Schema.Finite),
    "Fair market value per share, as reported by the ingested file.",
  ),
  last_seen_dataset_id: field(
    Schema.NullOr(Schema.String),
    "Identifier of the most recent ingested dataset in which this record still appeared.",
  ),
  unvested_repurchased: field(
    Schema.NullOr(Schema.Finite),
    "Unvested shares repurchased, as reported by the ingested file.",
  ),
  employee_grant_number: field(
    Schema.String,
    "Shareworks grant number for this employee, as reported by the ingested file.",
  ),
  estimated_forfeitures: field(
    Schema.NullOr(Schema.Finite),
    "Estimated forfeited share count, as reported by the ingested file.",
  ),
  forfeiture_rate_percent: field(
    Schema.NullOr(Schema.Finite),
    "Forfeiture rate, stored as the percent NUMBER itself.",
  ),
  total_estimated_expense: field(
    Schema.NullOr(Schema.Finite),
    "Total estimated expense, as reported by the ingested file.",
  ),
  actual_performance_factor: field(
    Schema.NullOr(Schema.Finite),
    "Actual performance factor applied, as reported by the ingested file.",
  ),
  estimated_performance_factor: field(
    Schema.NullOr(Schema.Finite),
    "Estimated performance factor, as reported by the ingested file.",
  ),
  total_actual_expense_to_accrue: field(
    Schema.NullOr(Schema.Finite),
    "Total actual expense to accrue, as reported by the ingested file.",
  ),
  total_actual_shares_to_expense: field(
    Schema.Finite,
    "Total actual shares to expense, as reported by the ingested file.",
  ),
  total_estimated_shares_to_expense: field(
    Schema.NullOr(Schema.Finite),
    "Total estimated shares to expense, as reported by the ingested file.",
  ),
};

export const EquityExpenseSchema = Schema.Struct({
  ...EquityExpenseFields,
  readAt,
})
  .annotate({ description: "Equity expense lines for accounting." })
  .pipe(Iceberg.identifier("id"));

export const EquityAmortizationFields = {
  id: field(Schema.String, "ID of the record."),
  row_hash: field(Schema.String, "Hash of the reported values on this record."),
  plan_name: field(Schema.String, "Equity plan name, as reported by the ingested file."),
  award_type: field(Schema.String, "Award type."),
  created_at: field(Timestamp, "Timestamp this record was first ingested."),
  grant_date: field(Schema.String, "Date the grant was issued, as reported by the ingested file."),
  grant_name: field(Schema.String, "Grant name, as reported by the ingested file."),
  updated_at: field(Timestamp, "Timestamp this record was last upserted, for incremental sync."),
  grant_price: field(
    Schema.NullOr(Schema.Finite),
    "Strike/grant price per unit, as reported by the ingested file.",
  ),
  source_file_id: field(
    Schema.String,
    "Identifier of the ingested Shareworks report file this record was last upserted from.",
  ),
  employee_number: field(
    Schema.String,
    "Shareworks employee number, as reported by the ingested file.",
  ),
  hris_profile_id: field(
    Schema.NullOr(Schema.Int),
    "Matched HRIS profile id, if employee_number could be resolved to one.",
  ),
  occurrence_index: field(
    Schema.Int,
    "Discriminates several records the source file reports for the same natural key.",
  ),
  valuation_status: field(Schema.NullOr(Schema.String), "Valuation status."),
  fair_value_per_share: field(
    Schema.NullOr(Schema.Finite),
    "Fair market value per share, as reported by the ingested file.",
  ),
  last_seen_dataset_id: field(
    Schema.NullOr(Schema.String),
    "Identifier of the most recent ingested dataset in which this record still appeared.",
  ),
  employee_grant_number: field(
    Schema.String,
    "Shareworks grant number for this employee, as reported by the ingested file.",
  ),
  total_estimated_expense: field(
    Schema.NullOr(Schema.Finite),
    "Total estimated expense, as reported by the ingested file.",
  ),
  actual_performance_factor: field(
    Schema.NullOr(Schema.Finite),
    "Actual performance factor applied, as reported by the ingested file.",
  ),
  estimated_performance_factor: field(
    Schema.NullOr(Schema.Finite),
    "Estimated performance factor, as reported by the ingested file.",
  ),
  within_period_shares_vesting: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Shares Vesting, as reported by the ingested file.",
  ),
  period_end_unamortized_shares: field(
    Schema.NullOr(Schema.Finite),
    "Period End > Unamortized Shares, as reported by the ingested file.",
  ),
  period_end_unamortized_expense: field(
    Schema.NullOr(Schema.Finite),
    "Period End > Unamortized Expense, as reported by the ingested file.",
  ),
  before_period_unamortized_shares: field(
    Schema.NullOr(Schema.Finite),
    "Before Period > Unamortized Shares, as reported by the ingested file.",
  ),
  before_period_unamortized_expense: field(
    Schema.NullOr(Schema.Finite),
    "Before Period > Unamortized Expense, as reported by the ingested file.",
  ),
  total_estimated_shares_to_expense: field(
    Schema.NullOr(Schema.Finite),
    "Total estimated shares to expense, as reported by the ingested file.",
  ),
  before_period_total_shares_accrued: field(
    Schema.NullOr(Schema.Finite),
    "Before Period > Total Shares Accrued, as reported by the ingested file.",
  ),
  within_period_total_shares_accrued: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Total Shares Accrued, as reported by the ingested file.",
  ),
  before_period_total_expense_accrued: field(
    Schema.NullOr(Schema.Finite),
    "Before Period > Total Expense Accrued, as reported by the ingested file.",
  ),
  within_period_total_expense_accrued: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Total Expense Accrued, as reported by the ingested file.",
  ),
  within_period_shares_exercised_released: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Shares Exercised / Released, as reported by the ingested file.",
  ),
  within_period_expense_fv_of_shares_vesting: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Expense (Fair Value) of Shares Vesting, as reported by the ingested file.",
  ),
  within_period_shares_early_exercised_vested: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Shares Early Exercised Vested, as reported by the ingested file.",
  ),
  period_end_life_to_date_total_shares_accrued: field(
    Schema.NullOr(Schema.Finite),
    "Period End > Life-to-Date Total Shares Accrued, as reported by the ingested file.",
  ),
  period_end_life_to_date_total_expense_accrued: field(
    Schema.NullOr(Schema.Finite),
    "Period End > Life-to-Date Total Expense Accrued, as reported by the ingested file.",
  ),
  period_end_weighted_avg_remaining_recognition_period: field(
    Schema.NullOr(Schema.Finite),
    "Period End > Weighted Average Remaining Recognition Period, as reported by the ingested file.",
  ),
  within_period_expense_fv_of_shares_exercised_released: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Expense (Fair Value) of Shares Exercised / Released, as reported by the ingested file.",
  ),
  within_period_expense_fv_of_shares_early_exercised_vested: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Expense (Fair Value) of Shares Early Exercised Vested, as reported by the ingested file.",
  ),
  within_period_agg_grant_price_of_shares_exercised_in_period: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Aggregate Grant Price of Shares Exercised in Period, as reported by the ingested file.",
  ),
  within_period_agg_grant_price_of_shares_early_exercised_vested: field(
    Schema.NullOr(Schema.Finite),
    "Within Period > Aggregate Grant Price of Shares Early Exercised Vested, as reported by the ingested file.",
  ),
};

export const EquityAmortizationSchema = Schema.Struct({
  ...EquityAmortizationFields,
  readAt,
})
  .annotate({ description: "Equity amortization lines for accounting." })
  .pipe(Iceberg.identifier("id"));

export const EquityOptionLedgerFields = {
  id: field(Schema.String, "ID of the record."),
  notes: field(Schema.NullOr(Schema.String), "Free-form notes, as reported by the ingested file."),
  row_hash: field(Schema.String, "Hash of the reported values on this record."),
  last_name: field(
    Schema.NullOr(Schema.String),
    "Employee last name, as reported by the ingested file.",
  ),
  plan_name: field(
    Schema.NullOr(Schema.String),
    "Equity plan name, as reported by the ingested file.",
  ),
  total_fmv: field(
    Schema.NullOr(Schema.Finite),
    "Total fair market value of the grant, as reported by the ingested file.",
  ),
  created_at: field(Timestamp, "Timestamp this record was first ingested."),
  first_name: field(
    Schema.NullOr(Schema.String),
    "Employee first name, as reported by the ingested file.",
  ),
  grant_date: field(
    Schema.NullOr(Schema.String),
    "Date the grant was issued, as reported by the ingested file.",
  ),
  grant_name: field(Schema.NullOr(Schema.String), "Grant name, as reported by the ingested file."),
  grant_type: field(Schema.NullOr(Schema.String), "Grant type."),
  updated_at: field(Timestamp, "Timestamp this record was last upserted, for incremental sync."),
  expire_date: field(
    Schema.NullOr(Schema.String),
    "Grant expiration date, as reported by the ingested file.",
  ),
  middle_name: field(
    Schema.NullOr(Schema.String),
    "Employee middle name, as reported by the ingested file.",
  ),
  grant_reason: field(
    Schema.NullOr(Schema.String),
    "Grant reason, as reported by the ingested file.",
  ),
  shares_expired: field(
    Schema.NullOr(Schema.Finite),
    "Shares expired, as reported by the ingested file.",
  ),
  source_file_id: field(
    Schema.String,
    "Identifier of the ingested Shareworks report file this record was last upserted from.",
  ),
  employee_number: field(
    Schema.NullOr(Schema.String),
    "Shareworks employee number, as reported by the ingested file.",
  ),
  hris_profile_id: field(
    Schema.NullOr(Schema.Int),
    "Matched HRIS profile id, if employee_number could be resolved to one.",
  ),
  state_exemption: field(
    Schema.NullOr(Schema.String),
    "State exemption, as reported by the ingested file.",
  ),
  occurrence_index: field(
    Schema.Int,
    "Discriminates several records the source file reports for the same natural key.",
  ),
  shares_cancelled: field(
    Schema.NullOr(Schema.Finite),
    "Shares cancelled, as reported by the ingested file.",
  ),
  vesting_schedule: field(
    Schema.NullOr(Schema.String),
    "Vesting schedule name, as reported by the ingested file.",
  ),
  federal_exemption: field(
    Schema.NullOr(Schema.String),
    "Federal exemption, as reported by the ingested file.",
  ),
  is_under_rule_701: field(
    Schema.NullOr(Schema.String),
    "Whether the grant is under Rule 701, as reported by the ingested file (verbatim text).",
  ),
  outstanding_vested: field(
    Schema.NullOr(Schema.Finite),
    "Outstanding vested shares, as reported by the ingested file.",
  ),
  shares_outstanding: field(
    Schema.NullOr(Schema.Finite),
    "Shares outstanding, as reported by the ingested file.",
  ),
  shares_repurchased: field(
    Schema.NullOr(Schema.Finite),
    "Shares repurchased, as reported by the ingested file.",
  ),
  vesting_start_date: field(
    Schema.NullOr(Schema.String),
    "Vesting start date, as reported by the ingested file.",
  ),
  no_of_shares_vested: field(
    Schema.NullOr(Schema.Finite),
    "Number of shares vested, as reported by the ingested file.",
  ),
  compensation_benefit: field(
    Schema.NullOr(Schema.Finite),
    "Compensation benefit amount, as reported by the ingested file.",
  ),
  last_seen_dataset_id: field(
    Schema.NullOr(Schema.String),
    "Identifier of the most recent ingested dataset in which this record still appeared.",
  ),
  no_of_shares_granted: field(
    Schema.NullOr(Schema.Finite),
    "Number of shares/units granted, as reported by the ingested file.",
  ),
  outstanding_unvested: field(
    Schema.NullOr(Schema.Finite),
    "Outstanding unvested shares, as reported by the ingested file.",
  ),
  total_exercise_price: field(
    Schema.NullOr(Schema.Finite),
    "Total exercise price for the grant, as reported by the ingested file.",
  ),
  employee_grant_number: field(
    Schema.String,
    "Shareworks grant number for this employee, as reported by the ingested file.",
  ),
  no_of_shares_unvested: field(
    Schema.NullOr(Schema.Finite),
    "Number of shares unvested, as reported by the ingested file.",
  ),
  preferred_share_price: field(
    Schema.NullOr(Schema.Finite),
    "Preferred share price, as reported by the ingested file.",
  ),
  early_exercise_allowed: field(
    Schema.NullOr(Schema.String),
    "Whether early exercise is allowed, as reported by the ingested file (verbatim text).",
  ),
  formatted_home_address: field(
    Schema.NullOr(Schema.String),
    "Formatted home address, as reported by the ingested file.",
  ),
  outstanding_exercisable: field(
    Schema.NullOr(Schema.Finite),
    "Outstanding exercisable shares, as reported by the ingested file.",
  ),
  exercise_price_per_share: field(
    Schema.NullOr(Schema.Finite),
    "Exercise price per share, as reported by the ingested file.",
  ),
  shares_exercised_released: field(
    Schema.NullOr(Schema.Finite),
    "Shares exercised/released, as reported by the ingested file.",
  ),
  carta_grant_acceptance_date: field(
    Schema.NullOr(Schema.String),
    "Carta - Grant Acceptance Date, as reported by the ingested file.",
  ),
  fmv_per_share_at_grant_date: field(
    Schema.NullOr(Schema.Finite),
    "Fair market value per share at grant date, as reported by the ingested file.",
  ),
  split_employee_grant_number: field(
    Schema.NullOr(Schema.String),
    "Split Employee Grant Number, as reported by the ingested file.",
  ),
  shares_subject_to_repurchase: field(
    Schema.NullOr(Schema.Finite),
    "Shares subject to repurchase, as reported by the ingested file.",
  ),
  grant_agreement_template_name: field(
    Schema.NullOr(Schema.String),
    "Grant agreement template name, as reported by the ingested file.",
  ),
  iso_csop_disqualification_date: field(
    Schema.NullOr(Schema.String),
    "ISO/CSOP disqualification date, as reported by the ingested file.",
  ),
  section_102_disqualification_date: field(
    Schema.NullOr(Schema.String),
    "'102 Disqualification date' in the source file (Section 102 of the Israeli tax ordinance).",
  ),
  shareworks_grant_agreement_print_instant: field(
    Schema.NullOr(Schema.String),
    "Shareworks - Grant Agreement - Print Instant, as reported by the ingested file.",
  ),
  stock_options_and_awards_employee_status: field(
    Schema.NullOr(Schema.String),
    "Stock Options and Awards Employee Status, as reported by the ingested file.",
  ),
  shareworks_grant_agreement_agreement_date: field(
    Schema.NullOr(Schema.String),
    "Shareworks - Grant Agreement - Agreement Date, as reported by the ingested file.",
  ),
  stock_options_and_awards_employee_status_effective_date: field(
    Schema.NullOr(Schema.String),
    "Stock Options and Awards Employee Status (Effective Date), as reported by the ingested file.",
  ),
};

export const EquityOptionLedgerSchema = Schema.Struct({
  ...EquityOptionLedgerFields,
  readAt,
})
  .annotate({ description: "Option ledger lines per grant." })
  .pipe(Iceberg.identifier("id"));

export const EquityParticipantFields = {
  id: field(Schema.String, "ID of the participant record."),
  email: field(
    Schema.NullOr(Schema.String),
    "Personal email address, as reported by the ingested file.",
  ),
  row_hash: field(Schema.String, "Hash of the reported values on this record."),
  full_name: field(
    Schema.NullOr(Schema.String),
    "Participant full name, as reported by the ingested file.",
  ),
  hire_date: field(Schema.NullOr(Schema.String), "Hire date, as reported by the ingested file."),
  created_at: field(Timestamp, "Timestamp this record was first ingested."),
  updated_at: field(Timestamp, "Timestamp this record was last upserted, for incremental sync."),
  cost_center: field(
    Schema.NullOr(Schema.String),
    "Cost center, as reported by the ingested file.",
  ),
  company_email: field(
    Schema.NullOr(Schema.String),
    "Company email address, as reported by the ingested file.",
  ),
  pre_clearance: field(
    Schema.NullOr(Schema.String),
    "Pre-clearance status, as reported by the ingested file.",
  ),
  source_file_id: field(
    Schema.String,
    "Identifier of the ingested Shareworks report file this record was last upserted from.",
  ),
  employee_number: field(
    Schema.String,
    "Shareworks employee number, as reported by the ingested file.",
  ),
  hris_profile_id: field(
    Schema.NullOr(Schema.Int),
    "Matched HRIS profile id, if employee_number could be resolved to one.",
  ),
  home_address_city: field(
    Schema.NullOr(Schema.String),
    "Home address city, as reported by the ingested file.",
  ),
  organization_name: field(
    Schema.NullOr(Schema.String),
    "Organization name, as reported by the ingested file.",
  ),
  current_employment: field(
    Schema.NullOr(Schema.String),
    "Current employment classification, as reported by the ingested file.",
  ),
  account_holder_type: field(
    Schema.NullOr(Schema.String),
    "Account holder type, as reported by the ingested file.",
  ),
  home_address_line_1: field(
    Schema.NullOr(Schema.String),
    "First line of the home address, as reported by the ingested file.",
  ),
  home_address_line_2: field(
    Schema.NullOr(Schema.String),
    "Second line of the home address, as reported by the ingested file.",
  ),
  home_address_country: field(
    Schema.NullOr(Schema.String),
    "Home address country, as reported by the ingested file.",
  ),
  last_seen_dataset_id: field(
    Schema.NullOr(Schema.String),
    "Identifier of the most recent ingested dataset in which this record still appeared.",
  ),
  account_activation_date: field(
    Schema.NullOr(Timestamp),
    "Moment the Shareworks account was activated.",
  ),
  alternate_employee_number: field(
    Schema.NullOr(Schema.String),
    "Alternate employee number, as reported by the ingested file.",
  ),
  cost_center_effective_date: field(
    Schema.NullOr(Schema.String),
    "Date the cost center took effect.",
  ),
  home_address_state_province: field(
    Schema.NullOr(Schema.String),
    "Home address state or province, as reported by the ingested file.",
  ),
  home_address_zip_postal_code: field(
    Schema.NullOr(Schema.String),
    "Home address ZIP or postal code, as reported by the ingested file.",
  ),
  current_employment_description: field(
    Schema.NullOr(Schema.String),
    "Free-text description of the current employment, as reported by the ingested file.",
  ),
  company_provided_personal_email: field(
    Schema.NullOr(Schema.String),
    "Personal email address supplied by the company, as reported by the ingested file.",
  ),
  current_employment_effective_date: field(
    Schema.NullOr(Schema.String),
    "Date the current employment classification took effect.",
  ),
  stock_options_and_awards_employee_status: field(
    Schema.NullOr(Schema.String),
    "Stock options and awards employee status, as reported by the ingested file.",
  ),
  stock_options_and_awards_employee_status_effective_date: field(
    Schema.NullOr(Schema.String),
    "Date the stock options and awards employee status took effect.",
  ),
};

export const EquityParticipantSchema = Schema.Struct({
  ...EquityParticipantFields,
  readAt,
})
  .annotate({
    description: "People in equity plans. Social security numbers are not stored.",
  })
  .pipe(Iceberg.identifier("id"));

export const EquityValuationFields = {
  id: field(Schema.String, "ID of the record."),
  row_hash: field(Schema.String, "Hash of the reported values on this record."),
  plan_name: field(Schema.String, "Equity plan name, as reported by the ingested file."),
  award_type: field(Schema.String, "Award type."),
  created_at: field(Timestamp, "Timestamp this record was first ingested."),
  grant_date: field(Schema.String, "Date the grant was issued, as reported by the ingested file."),
  grant_name: field(Schema.String, "Grant name, as reported by the ingested file."),
  updated_at: field(Timestamp, "Timestamp this record was last upserted, for incremental sync."),
  grant_price: field(
    Schema.Finite,
    "Strike/grant price per unit, as reported by the ingested file.",
  ),
  market_price: field(Schema.Finite, "Market price per unit, as reported by the ingested file."),
  expected_life: field(
    Schema.NullOr(Schema.Finite),
    "Expected life of the award (years), as reported by the ingested file.",
  ),
  source_file_id: field(
    Schema.String,
    "Identifier of the ingested Shareworks report file this record was last upserted from.",
  ),
  valuation_type: field(Schema.String, "Valuation type, as reported by the ingested file."),
  volatility_type: field(
    Schema.NullOr(Schema.String),
    "Volatility type, as reported by the ingested file.",
  ),
  occurrence_index: field(
    Schema.Int,
    "Discriminates several records the source file reports for the same natural key.",
  ),
  original_granted: field(
    Schema.Finite,
    "Original granted share count, as reported by the ingested file.",
  ),
  expected_life_type: field(
    Schema.NullOr(Schema.String),
    "Expected life type, as reported by the ingested file.",
  ),
  original_vest_date: field(
    Schema.NullOr(Schema.String),
    "Original vest date, as reported by the ingested file.",
  ),
  volatility_percent: field(
    Schema.NullOr(Schema.Finite),
    "Volatility, stored as the percent NUMBER itself, NOT a fraction.",
  ),
  amortization_method: field(Schema.String, "Amortization method."),
  dividend_yield_type: field(
    Schema.NullOr(Schema.String),
    "Dividend yield type, as reported by the ingested file.",
  ),
  risk_free_rate_type: field(
    Schema.NullOr(Schema.String),
    "Risk-free rate type, as reported by the ingested file.",
  ),
  fair_value_per_share: field(
    Schema.Finite,
    "Fair market value per share, as reported by the ingested file.",
  ),
  last_seen_dataset_id: field(
    Schema.NullOr(Schema.String),
    "Identifier of the most recent ingested dataset in which this record still appeared.",
  ),
  employee_grant_number: field(
    Schema.String,
    "Shareworks grant number for this employee, as reported by the ingested file.",
  ),
  risk_free_rate_source: field(
    Schema.NullOr(Schema.String),
    "Risk-free rate source, as reported by the ingested file.",
  ),
  dividend_yield_percent: field(
    Schema.NullOr(Schema.Finite),
    "Dividend yield, stored as the percent NUMBER itself, NOT a fraction.",
  ),
  risk_free_rate_percent: field(
    Schema.NullOr(Schema.Finite),
    "Risk-free rate, stored as the percent NUMBER itself, NOT a fraction.",
  ),
  expense_valuation_model: field(Schema.String, "Expense valuation model."),
  forfeiture_rate_percent: field(
    Schema.Finite,
    "Forfeiture rate, stored as the percent NUMBER itself.",
  ),
  original_performance_rule: field(
    Schema.NullOr(Schema.String),
    "Original performance rule, as reported by the ingested file.",
  ),
  expense_amortization_start_date: field(
    Schema.String,
    "Expense amortization start date, as reported by the ingested file.",
  ),
  forfeiture_rate_calculation_method: field(
    Schema.String,
    "Forfeiture rate calculation method, as reported by the ingested file.",
  ),
};

export const EquityValuationSchema = Schema.Struct({
  ...EquityValuationFields,
  readAt,
})
  .annotate({ description: "Equity valuations per grant." })
  .pipe(Iceberg.identifier("id"));
