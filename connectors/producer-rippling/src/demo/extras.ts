import type { Demo } from "@useairfoil/connector-kit";

import type { Worker } from "./worker";

import {
  apps,
  clock,
  company,
  day,
  financeCategories,
  kind,
  objectId,
  type Rows,
  time,
  dayMs,
} from "./shared";

/** A laptop for office staff, app accounts, sign-ins and spend. */
export const extrasRows = (worker: Worker, context: Demo.DemoContext): Rows => {
  const { faker } = context;
  const { daysAgo } = clock(context);
  const {
    index,
    id,
    workerId,
    title,
    department,
    hourly,
    uk,
    entity,
    startDate,
    updated,
    terminated,
    workEmail,
    money,
  } = worker;
  const hasLaptop = !hourly;
  const device = id(kind.row, 60);
  const appAccounts = hourly ? apps.slice(2) : apps;
  const spend = !hourly && faker.datatype.boolean({ probability: 0.6 });
  const category = faker.number.int({ min: 0, max: financeCategories.length - 1 });
  const spendLine = (amount: number) => ({
    id: id(kind.row, 90),
    amount: money(amount),
    category_id: objectId(kind.category, category),
    category_name: financeCategories[category],
    dimension_choices: JSON.stringify({ DEPARTMENT: objectId(kind.department, department) }),
  });
  const spendFields = (amount: number, at: Date) => ({
    created_at: at,
    updated_at: at,
    worker_id: workerId,
    entity_id: objectId(kind.legalEntity, entity),
    vendor_id: objectId(kind.vendor, category),
    company_amount: money(amount),
    merchant_amount: money(amount),
    accounting_date: day(at),
    gl_sync_state: "SYNCED",
    line_items: [spendLine(amount)],
  });
  const cardAmount = faker.number.float({ min: 8, max: 450, fractionDigits: 2 });
  const expense = faker.number.float({ min: 12, max: 900, fractionDigits: 2 });
  return {
    devices: hasLaptop
      ? [
          {
            id: device,
            created_at: startDate,
            updated_at: daysAgo(faker.number.int({ max: 3 })),
            worker_id: terminated ? null : workerId,
            platform: "MACOS",
            model: "Mac15,6",
            os_name: "macOS",
            os_version: "15.6",
            serial_number: faker.string.alphanumeric({ length: 10, casing: "upper" }),
            enrollment_status: "ENROLLED",
            lifecycle_state: terminated ? "READY" : "ACTIVE",
            is_managed: true,
            is_encrypted: true,
            mdm_provider: "RIPPLING",
            last_checkin_at: time(daysAgo(0.2)),
            pending_actions_id: [],
          },
        ]
      : [],
    device_orders: hasLaptop
      ? [
          {
            id: id(kind.row, 61),
            created_at: new Date(startDate.getTime() - 10 * dayMs),
            updated_at: new Date(startDate.getTime() - 3 * dayMs),
            worker_id: workerId,
            order_type: "New Device Order",
            status: "COMPLETED",
            completed_at: time(new Date(startDate.getTime() - 3 * dayMs)),
            warehouse_provider: "CDW",
            cancel_requested: false,
          },
        ]
      : [],
    app_users: appAccounts.map((app, n) => ({
      id: id(kind.row, 70 + n),
      created_at: startDate,
      updated_at: updated,
      worker_id: workerId,
      app_handle: app,
      app_display_name: app === "github" ? "GitHub" : app[0].toUpperCase() + app.slice(1),
      external_email: workEmail,
      spoke_user_identifier: workEmail,
      match_state: "MATCHED",
      push_state: terminated ? "SUSPENDED" : "ACTIVE",
    })),
    activity_log: terminated
      ? []
      : [1, 2].map((n) => {
          const at = daysAgo(n * 0.7);
          return {
            id: id(kind.row, 80 + n),
            created_at: at,
            updated_at: at,
            occurred_at: time(at),
            event_type: "USER_LOGIN_SUCCESS",
            actor_type: "WORKER",
            worker_id: workerId,
            status: "SUCCESS",
            source_app_handle: "rippling",
            targets: [{ id: workerId, type: "WORKER" }],
            request_context: { browser: "Chrome", operating_system: "Mac OS X", device: "Mac" },
          };
        }),
    card_transactions: spend
      ? [
          {
            ...spendFields(cardAmount, daysAgo(faker.number.int({ min: 1, max: 40 }))),
            id: id(kind.row, 91),
            card_id: id(kind.row, 99),
            transaction_type: "CARD_TRANSACTION",
            transaction_date: time(daysAgo(2)),
            approval_status: "APPROVED",
            memo: `${financeCategories[category]} for ${company.name}`,
            receipts: [{ file_name: "receipt.pdf", content_type: "application/pdf" }],
          },
        ]
      : [],
    reimbursements: spend
      ? [
          {
            ...spendFields(expense, daysAgo(faker.number.int({ min: 1, max: 60 }))),
            id: id(kind.row, 92),
            transaction_type: "REIMBURSEMENT",
            approval_status: "ACTIONED",
            payout_amount: money(expense),
            payout_method: uk ? "GLOBAL_PAYROLL" : "US_PAYROLL",
            receipt: { file_name: "receipt.jpg" },
          },
        ]
      : [],
    bills:
      title === 4
        ? [
            {
              ...spendFields(1200, daysAgo(10)),
              id: id(kind.row, 93),
              submitter_id: workerId,
              transaction_type: "BILL_PAYMENT",
              approval_status: "APPROVED",
              invoice_number: `INV-${5000 + index}`,
              invoice_date: day(daysAgo(12)),
              due_date: day(daysAgo(-18)),
              credit_method: "ACH",
              payment_amount: money(1200),
              invoice: { file_name: `INV-${5000 + index}.pdf` },
            },
          ]
        : [],
  };
};
