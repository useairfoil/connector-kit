import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import * as Manifest from "@useairfoil/connector-kit/manifest";

import { tableSchemas } from "./tables";
import { webhookCategories } from "./webhook/events";

const connectionFields = {
  clientId: Manifest.string({
    runtimeKey: "XERO_CLIENT_ID",
    description:
      'Client ID of your Xero "Just my organisation" app, from developer.xero.com > My Apps.',
  }),
  clientSecret: Manifest.secret({
    runtimeKey: "XERO_CLIENT_SECRET",
    description: "Client secret of the same app.",
  }),
  payroll: Manifest.boolean({
    runtimeKey: "XERO_PAYROLL",
    description:
      "Set to `true` if the app has the payroll scopes. Payroll scopes need a payroll admin.",
    default: false,
  }),
};

const webhookFields = {
  webhookKey: Manifest.optional(
    Manifest.secret({
      runtimeKey: "XERO_WEBHOOK_KEY",
      description: "Webhook key from the app's Webhooks page. Turns on webhooks.",
    }),
  ),
};

export const XeroConnectionConfigDef = Manifest.defineConfig(connectionFields);
export const XeroWebhookConfigDef = Manifest.defineConfig(webhookFields);
export const XeroConfigDef = Manifest.defineConfig({
  ...connectionFields,
  ...webhookFields,
});

export type XeroConnectionConfig = Manifest.ConfigValuesOf<typeof XeroConnectionConfigDef>;
export type XeroWebhookConfig = Manifest.ConfigValuesOf<typeof XeroWebhookConfigDef>;
export type XeroConfig = Manifest.ConfigValuesOf<typeof XeroConfigDef>;

type Capability = "backfill" | "changes" | "webhook";

const resource = (name: string, capabilities: ReadonlyArray<Capability>) => ({
  name,
  description: Iceberg.resolveDescription(tableSchemas[name]),
  capabilities,
});

const pushed = ["backfill", "changes", "webhook"] as const;
const polled = ["backfill", "changes"] as const;
const changesOnly = ["changes"] as const;

const resources = [
  resource("organisation", changesOnly),
  resource("accounts", changesOnly),
  resource("contacts", pushed),
  resource("contact_groups", changesOnly),
  resource("invoices", pushed),
  resource("credit_notes", pushed),
  resource("payments", pushed),
  resource("batch_payments", polled),
  resource("overpayments", pushed),
  resource("prepayments", pushed),
  resource("bank_transactions", polled),
  resource("bank_transfers", polled),
  resource("manual_journals", polled),
  resource("purchase_orders", polled),
  resource("quotes", polled),
  resource("repeating_invoices", changesOnly),
  resource("linked_transactions", changesOnly),
  resource("items", changesOnly),
  resource("tax_rates", changesOnly),
  resource("tracking_categories", changesOnly),
  resource("currencies", changesOnly),
  resource("branding_themes", changesOnly),
  resource("users", changesOnly),
  resource("budgets", changesOnly),
  resource("history", polled),
  resource("attachments", changesOnly),
  resource("report_cells", polled),
  resource("aged_report_cells", changesOnly),
  resource("tax_reports", changesOnly),
  resource("ten_ninety_nine", changesOnly),
  resource("assets", changesOnly),
  resource("asset_types", changesOnly),
  resource("asset_settings", changesOnly),
  resource("projects", changesOnly),
  resource("project_tasks", changesOnly),
  resource("project_time_entries", changesOnly),
  resource("project_users", changesOnly),
  resource("files", changesOnly),
  resource("folders", changesOnly),
  resource("file_associations", changesOnly),
  resource("payroll_au_employees", polled),
  resource("payroll_au_leave_applications", polled),
  resource("payroll_au_payroll_calendars", polled),
  resource("payroll_au_pay_runs", polled),
  resource("payroll_au_super_funds", polled),
  resource("payroll_au_timesheets", polled),
  resource("payroll_au_payslips", polled),
  resource("payroll_au_earnings_rates", changesOnly),
  resource("payroll_au_deduction_types", changesOnly),
  resource("payroll_au_leave_types", changesOnly),
  resource("payroll_au_reimbursement_types", changesOnly),
  resource("payroll_au_settings", changesOnly),
  resource("payroll_uk_employees", changesOnly),
  resource("payroll_uk_earnings_rates", changesOnly),
  resource("payroll_uk_deductions", changesOnly),
  resource("payroll_uk_leave_types", changesOnly),
  resource("payroll_uk_reimbursements", changesOnly),
  resource("payroll_uk_pay_run_calendars", changesOnly),
  resource("payroll_uk_pay_runs", changesOnly),
  resource("payroll_uk_timesheets", changesOnly),
  resource("payroll_uk_benefits", changesOnly),
  resource("payroll_uk_earnings_orders", changesOnly),
  resource("payroll_uk_payslips", changesOnly),
  resource("payroll_uk_settings", changesOnly),
  resource("payroll_uk_employee_tax", changesOnly),
  resource("payroll_uk_employee_leave", changesOnly),
  resource("payroll_uk_employee_leave_balances", changesOnly),
  resource("payroll_uk_employee_leave_types", changesOnly),
  resource("payroll_uk_employee_pay_templates", changesOnly),
  resource("payroll_uk_salary_and_wages", changesOnly),
  resource("payroll_uk_statutory_leaves", changesOnly),
  resource("payroll_nz_employees", changesOnly),
  resource("payroll_nz_earnings_rates", changesOnly),
  resource("payroll_nz_deductions", changesOnly),
  resource("payroll_nz_leave_types", changesOnly),
  resource("payroll_nz_reimbursements", changesOnly),
  resource("payroll_nz_pay_run_calendars", changesOnly),
  resource("payroll_nz_pay_runs", changesOnly),
  resource("payroll_nz_timesheets", changesOnly),
  resource("payroll_nz_statutory_deductions", changesOnly),
  resource("payroll_nz_superannuations", changesOnly),
  resource("payroll_nz_payslips", changesOnly),
  resource("payroll_nz_settings", changesOnly),
  resource("payroll_nz_employee_tax", changesOnly),
  resource("payroll_nz_employee_leave", changesOnly),
  resource("payroll_nz_employee_leave_balances", changesOnly),
  resource("payroll_nz_employee_leave_types", changesOnly),
  resource("payroll_nz_employee_pay_templates", changesOnly),
  resource("payroll_nz_salary_and_wages", changesOnly),
  resource("payroll_nz_employee_opening_balances", changesOnly),
  resource("payroll_nz_employee_working_patterns", changesOnly),
];

export const manifest = Manifest.define({
  name: "producer-xero",
  title: "Xero",
  config: XeroConfigDef.spec,
  resources,
  webhook: {
    path: "/webhook",
    requirement: "optional",
    events: Object.entries(webhookCategories).map(([resource, category]) => ({
      resource,
      types: [`${category}.CREATE`, `${category}.UPDATE`],
    })),
    configFields: ["webhookKey"],
    documentationUrl: "https://developer.xero.com/documentation/guides/webhooks/overview",
  },
});
