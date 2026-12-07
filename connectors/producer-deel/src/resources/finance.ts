import { Resource } from "@useairfoil/connector-kit";
import { Effect, Option, Schema, Struct } from "effect";

import {
  AdjustmentCategoryFields,
  AdjustmentCategorySchema,
  DeelInvoiceFields,
  DeelInvoiceSchema,
  InvoiceAdjustmentFields,
  InvoiceAdjustmentSchema,
  InvoiceFields,
  InvoiceSchema,
  PaymentBreakdownFields,
  PaymentBreakdownSchema,
  PaymentFields,
  PaymentSchema,
  RefundBreakdownFields,
  RefundBreakdownSchema,
  RefundStatementFields,
  RefundStatementSchema,
} from "../schemas/finance";
import {
  dateRange,
  day,
  perParentRows,
  perParentSnapshot,
  type ResourceContext,
  snapshot,
  window,
} from "./shared";

const PaymentApiSchema = Schema.Struct(PaymentFields);
const PaymentBreakdownApiSchema = Schema.Struct(PaymentBreakdownFields).mapFields(
  Struct.omit(["key", "payment_id"]),
);

// The newest stable version of `GET /payments`.
const paymentsVersion = "2026-07-06";
const payments = { kind: "cursor" } as const;

export const makeInvoices = Effect.fnUntraced(function* ({
  client,
  lookbackDays,
}: ResourceContext) {
  return Resource.entity({
    name: "invoices",
    rowSchema: InvoiceSchema,
    version: "readTime",
    ...(yield* window(
      {
        client,
        item: Schema.Struct(InvoiceFields),
        path: "/invoices",
        request: {
          // Without `status=all`, only paid invoices come back. `cor` adds
          // Contractor of Record invoices.
          params: { status: "all", include: "cor" },
          paging: { kind: "offset", size: 50 },
        },
      },
      lookbackDays,
      (from, to) => ({
        ...Option.match(from, {
          onNone: () => ({}),
          onSome: (at) => ({ issued_from_date: day(at) }),
        }),
        issued_to_date: day(to),
      }),
    )),
  });
});

export const makeDeelInvoices = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "deel_invoices",
    rowSchema: DeelInvoiceSchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(DeelInvoiceFields), "/invoices/deel", {
        paging: { kind: "offset", size: 50 },
      }),
    )),
  });
});

export const makePayments = Effect.fnUntraced(function* ({
  client,
  lookbackDays,
}: ResourceContext) {
  return Resource.entity({
    name: "payments",
    rowSchema: PaymentSchema,
    version: "readTime",
    ...(yield* window(
      {
        client,
        item: PaymentApiSchema,
        path: "/payments",
        request: { version: paymentsVersion, itemsIn: "data.rows", paging: payments },
      },
      lookbackDays,
      dateRange,
    )),
  });
});

export const makeRefundStatements = Effect.fnUntraced(function* ({
  client,
  lookbackDays,
}: ResourceContext) {
  return Resource.entity({
    name: "refund_statements",
    rowSchema: RefundStatementSchema,
    version: "readTime",
    ...(yield* window(
      {
        client,
        item: Schema.Struct(RefundStatementFields),
        path: "/refund-statements",
        request: { itemsIn: "data.rows", paging: payments },
      },
      lookbackDays,
      dateRange,
    )),
  });
});

export const makeInvoiceAdjustments = Effect.fnUntraced(function* ({
  client,
  lookbackDays,
}: ResourceContext) {
  return Resource.entity({
    name: "invoice_adjustments",
    rowSchema: InvoiceAdjustmentSchema,
    version: "readTime",
    ...(yield* window(
      {
        client,
        item: Schema.Struct(InvoiceAdjustmentFields),
        path: "/invoice-adjustments",
        request: { paging: { kind: "offset", size: 100 } },
      },
      lookbackDays,
      // By submit date.
      dateRange,
    )),
  });
});

export const makeAdjustmentCategories = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  return Resource.entity({
    name: "adjustment_categories",
    rowSchema: AdjustmentCategorySchema,
    version: "readAt",
    ...(yield* snapshot(
      client.list(Schema.Struct(AdjustmentCategoryFields), "/adjustments/categories"),
    )),
  });
});

export const makePaymentBreakdowns = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  const read = perParentRows(
    client.list(PaymentApiSchema, "/payments", {
      version: paymentsVersion,
      itemsIn: "data.rows",
      paging: payments,
    }),
    (payment) =>
      client.listIfFound(PaymentBreakdownApiSchema, `/payments/${payment.id}/breakdown`).pipe(
        Effect.map((rows) =>
          rows.map((row) => ({
            ...row,
            key: [payment.id, row.contract_id ?? "", row.invoice_id ?? ""].join(":"),
            payment_id: payment.id,
          })),
        ),
      ),
  );
  return Resource.entity({
    name: "payment_breakdowns",
    rowSchema: PaymentBreakdownSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});

export const makeRefundBreakdowns = Effect.fnUntraced(function* ({ client }: ResourceContext) {
  const read = perParentRows(
    client.list(Schema.Struct(RefundStatementFields), "/refund-statements", {
      itemsIn: "data.rows",
      paging: payments,
    }),
    (statement) =>
      client
        .listIfFound(
          Schema.Struct(RefundBreakdownFields).mapFields(
            Struct.omit(["key", "refund_statement_id"]),
          ),
          `/refund-statements/${statement.id}/breakdown`,
          { paging: { kind: "cursor" } },
        )
        .pipe(
          Effect.map((rows) =>
            rows.map((row) => ({
              ...row,
              key: `${statement.id}:${row.id}`,
              refund_statement_id: statement.id,
            })),
          ),
        ),
  );
  return Resource.entity({
    name: "refund_breakdowns",
    rowSchema: RefundBreakdownSchema,
    version: "readAt",
    ...(yield* perParentSnapshot(read)),
  });
});
