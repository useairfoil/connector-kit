import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { field, Json, Long, Optional, readAt, Timestamp } from "./shared";

export const GpPayslipFields = {
  worker_id: field(Schema.String, "Person in `people`, by `id`."),
  id: field(Schema.String, "ID."),
  to: field(Schema.String, "End date of the payslip period."),
  from: field(Schema.String, "Start date of the payslip period."),
  status: field(
    Schema.String,
    "Current status of the payslip (e.g., AVAILABLE, PENDING, PUBLISHED).",
  ),
};

export const GpPayslipSchema = Schema.Struct({ ...GpPayslipFields, readAt })
  .annotate({
    description: "Payslips of Global Payroll employees. The PDFs are not stored.",
  })
  .pipe(Iceberg.identifier("id"));

export const CostCenterFields = {
  legal_entity_id: field(Schema.String, "Legal entity in `legal_entities`."),
  id: field(Long, "Cost center Id."),
  created_at: field(Optional(Timestamp), "Cost center date of registration on Deel."),
  updated_at: field(Optional(Timestamp), "Cost center date of most recent update on Deel."),
  cost_center_name: field(Optional(Schema.String), "Cost center name to be displayed."),
  cost_center_number: field(Optional(Schema.String), "Cost center code."),
};

export const CostCenterSchema = Schema.Struct({ ...CostCenterFields, readAt })
  .annotate({ description: "Cost centers of each legal entity." })
  .pipe(Iceberg.identifier("id"));

export const PayrollCycleFields = {
  id: field(Schema.String, "ID of the payroll cycle."),
  type: field(
    Optional(Schema.String),
    "Type of payroll cycle (e.g., OFFCYCLE, REGULAR): `OFFCYCLE`, `REGULAR`.",
  ),
  date_end: field(Optional(Timestamp), "End date of the payroll cycle."),
  date_start: field(Optional(Timestamp), "Start date of the payroll cycle."),
  has_g2n_report: field(
    Optional(Schema.Boolean),
    "Whether a Gross-to-Net report is available for this payroll cycle.",
  ),
  legal_entity_id: field(Optional(Schema.String), "ID of the associated legal entity."),
  payroll_group_id: field(Optional(Schema.String), "ID of the payroll group."),
};

export const PayrollCycleSchema = Schema.Struct({
  ...PayrollCycleFields,
  readAt,
})
  .annotate({ description: "Payroll cycles of each legal entity." })
  .pipe(Iceberg.identifier("id"));

export const PayrollReportFields = {
  legal_entity_id: field(Schema.String, "Legal entity in `legal_entities`."),
  id: field(Schema.String, "ID."),
  status: field(Schema.String, "Status of the payroll event (e.g., OPEN, CLOSED)."),
  end_date: field(Timestamp, "End date of the payroll event."),
  lock_date: field(Optional(Timestamp), "Date when the payroll event is locked."),
  start_date: field(Timestamp, "Start date of the payroll event."),
};

export const PayrollReportSchema = Schema.Struct({
  ...PayrollReportFields,
  readAt,
})
  .annotate({
    description: "Global Payroll reports of each legal entity, one per pay period.",
  })
  .pipe(Iceberg.identifier("id"));

export const GrossToNetFields = {
  key: field(Schema.String, "Cycle ID and contract ID, joined by `:`."),
  cycle_id: field(Schema.String, "Payroll cycle in `payroll_cycles`."),
  items: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          label: field(Optional(Schema.String), "Label of the payroll item."),
          value: field(Optional(Schema.Finite), "Value associated with the payroll item."),
          category: field(Optional(Schema.String), "Category of the item."),
          sub_category: field(Optional(Schema.String), "Sub-category of the item."),
          category_group: field(
            Optional(Schema.String),
            "Category group for the reporting label: `ADDITIONS`, `DEDUCTIONS`, `BENEFITS`, `INFOS`, `CONTRIBUTIONS`, `TOTALS`.",
          ),
        }),
      ),
    ),
    "List of payroll-related items.",
  ),
  currency: field(Optional(Schema.String), "Currency associated with the payroll event."),
  contract_oid: field(Optional(Schema.String), "ID."),
  payment_data: field(
    Optional(
      Schema.Struct({
        conversion_rate: field(
          Optional(Schema.String),
          "Conversion rate applied between the payroll currency and the payment currency.",
        ),
        payment_currency: field(Optional(Schema.String), "Currency in which the payment is made."),
      }),
    ),
    "Payment details associated with the payroll event.",
  ),
};

export const GrossToNetSchema = Schema.Struct({ ...GrossToNetFields, readAt })
  .annotate({
    description: "Gross-to-net pay of each contract in each payroll cycle, as a list of lines.",
  })
  .pipe(Iceberg.identifier("key"));

export const PayrollGroupFields = {
  legal_entity_id: field(Schema.String, "Legal entity in `legal_entities`."),
  id: field(Schema.String, "ID."),
  name: field(Schema.String, "Human-readable name of the payroll group."),
  calendars: field(
    Schema.Array(
      Schema.Struct({
        id: field(Schema.String, "ID."),
        values: field(
          Schema.optionalKey(Json),
          "Map of calendar milestone keys to their scheduled date-time values.",
        ),
        calendar_type: field(Schema.String, "Type of the calendar, such as `REGULAR`."),
      }),
    ),
    "REGULAR calendars for this group within the requested year.",
  ),
  is_active: field(Schema.Boolean, "Whether the payroll group is currently active."),
  regular_cycle_cadence: field(
    Schema.String,
    "Frequency at which regular payroll cycles are run for this group: `WEEKLY`, `BIWEEKLY`, `MONTHLY`, `BIMONTHLY`, `FOUR_WEEKLY`, `QUARTERLY`.",
  ),
};

export const PayrollGroupSchema = Schema.Struct({ ...PayrollGroupFields, readAt })
  .annotate({ description: "Payroll groups of each legal entity, with this year's pay calendar." })
  .pipe(Iceberg.identifier("id"));
