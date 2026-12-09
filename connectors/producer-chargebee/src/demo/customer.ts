import type { Demo } from "@useairfoil/connector-kit";

import type { GroupRows } from "./tables";

import {
  apiCallsAddon,
  apiCallsPrice,
  businessEntityId,
  clock,
  coupons,
  onboardingCharge,
  onboardingPrice,
  plans,
  priceId,
  seatPrice,
  seatsAddon,
} from "./shared";

const noCustomFields: ReadonlyMap<string, string> = new Map();
const maxInvoices = 12;
const taxRate = 0.0825;
const states = [
  ["California", "CA"],
  ["New York", "NY"],
  ["Texas", "TX"],
  ["Washington", "WA"],
  ["Illinois", "IL"],
] as const;
const industries = ["Retail", "Software", "Healthcare", "Logistics", "Education"] as const;

/**
 * One group is one customer: their card, subscription, invoices and payments,
 * API usage, events, and now and then a credit note, quote, order, credit,
 * comment, gift, dispute or app store subscription.
 */
export const customerRows = (index: number, context: Demo.DemoContext): GroupRows => {
  const { faker, now } = context;
  const { daysAgo, addDays } = clock(context);

  const customerId = faker.string.alphanumeric({ length: 17, casing: "mixed" });
  const firstName = faker.person.firstName();
  const lastName = faker.person.lastName();
  const email = faker.internet.exampleEmail({ firstName, lastName }).toLowerCase();
  const company = faker.company.name();
  const signedUp = daysAgo(faker.number.int({ min: 20, max: 400 }));
  const [planItem, planName, planCents] = faker.helpers.weightedArrayElement<
    (typeof plans)[number]
  >([
    { weight: 5, value: plans[0] },
    { weight: 3, value: plans[1] },
    { weight: 1, value: plans[2] },
  ]);
  const seats = faker.number.int({ min: 0, max: 8 });
  const cancelled = faker.datatype.boolean(0.12);
  const coupon = faker.helpers.maybe(() => coupons[0], { probability: 0.25 });
  const [state, stateCode] = faker.helpers.arrayElement(states);
  const billingAddress = {
    first_name: firstName,
    last_name: lastName,
    email,
    company,
    line1: faker.location.streetAddress(),
    city: faker.location.city(),
    state_code: stateCode,
    state,
    country: "US",
    zip: faker.location.zipCode("#####"),
    validation_status: "not_validated",
  };

  const paymentSourceId = `pm_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`;
  const last4 = faker.string.numeric(4);
  const brand = faker.helpers.arrayElement(["visa", "mastercard", "american_express"]);
  const subscriptionId = faker.string.alphanumeric({ length: 17, casing: "mixed" });

  // Monthly invoices from sign-up, the newest first, up to `maxInvoices`.
  const invoiceDates = Array.from({ length: maxInvoices }, (_, month) =>
    addDays(signedUp, month * 30),
  )
    .filter((date) => date <= now)
    .slice(0, cancelled ? 3 : maxInvoices);
  const lastInvoice = invoiceDates.at(-1) ?? signedUp;
  const cancelledAt = cancelled ? addDays(lastInvoice, 20) : undefined;
  const status = cancelledAt === undefined || cancelledAt > now ? "active" : "cancelled";

  const invoices = invoiceDates.map((date, month) => {
    const id = String(10000 + index * maxInvoices + month);
    const usage = faker.number.int({ min: 0, max: 400 });
    const lines = [
      {
        id: `li_${id}_plan`,
        subscription_id: subscriptionId,
        date_from: date,
        date_to: addDays(date, 30),
        unit_amount: BigInt(planCents),
        quantity: 1,
        amount: BigInt(planCents),
        pricing_model: "flat_fee",
        is_taxed: true,
        description: `${planName} Monthly`,
        entity_type: "plan_item_price",
        entity_id: priceId(planItem),
        customer_id: customerId,
      },
      ...(seats > 0
        ? [
            {
              id: `li_${id}_seats`,
              subscription_id: subscriptionId,
              date_from: date,
              date_to: addDays(date, 30),
              unit_amount: BigInt(seatPrice),
              quantity: seats,
              amount: BigInt(seatPrice * seats),
              pricing_model: "per_unit",
              is_taxed: true,
              description: "Extra seats",
              entity_type: "addon_item_price",
              entity_id: priceId(seatsAddon),
              customer_id: customerId,
            },
          ]
        : []),
      {
        id: `li_${id}_api`,
        subscription_id: subscriptionId,
        date_from: addDays(date, -30),
        date_to: date,
        unit_amount: BigInt(apiCallsPrice),
        quantity: usage,
        amount: BigInt(apiCallsPrice * usage),
        pricing_model: "per_unit",
        is_taxed: true,
        metered: true,
        description: "API calls (per 1,000)",
        entity_type: "addon_item_price",
        entity_id: priceId(apiCallsAddon),
        customer_id: customerId,
      },
      ...(month === 0
        ? [
            {
              id: `li_${id}_onboarding`,
              date_from: date,
              date_to: date,
              unit_amount: BigInt(onboardingPrice),
              quantity: 1,
              amount: BigInt(onboardingPrice),
              pricing_model: "flat_fee",
              is_taxed: true,
              description: "Onboarding session",
              entity_type: "charge_item_price",
              entity_id: priceId(onboardingCharge),
              customer_id: customerId,
            },
          ]
        : []),
    ];
    const subTotal = lines.reduce((sum, line) => sum + line.amount, 0n);
    const discount = coupon && month < 3 ? (subTotal * BigInt(coupon[2])) / 100n : 0n;
    const tax = BigInt(Math.round(Number(subTotal - discount) * taxRate));
    const total = subTotal - discount + tax;
    const failed = faker.datatype.boolean(0.05);
    const paidAt = addDays(date, failed ? 3 : 0);
    const txnId = `txn_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`;
    return { id, date, lines, subTotal, discount, tax, total, failed, paidAt, txnId, usage };
  });
  const unpaid = invoices.at(-1)?.failed && status === "active";

  const event = (eventType: string, at: Date, content: object) => ({
    id: `ev_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
    occurred_at: at,
    source: "scheduled_job",
    event_type: eventType,
    api_version: "v2",
    content: JSON.stringify(content),
  });

  const rows = {
    customers: [
      {
        id: customerId,
        first_name: firstName,
        last_name: lastName,
        email,
        phone: faker.phone.number({ style: "national" }),
        company,
        auto_collection: "on",
        net_term_days: 0,
        allow_direct_debit: false,
        created_at: signedUp,
        taxability: "taxable",
        updated_at: lastInvoice,
        locale: "en",
        pii_cleared: "active",
        channel: "web",
        payment_method: {
          type: "card",
          gateway: "stripe",
          gateway_account_id: "gw_northwind_stripe",
          status: "valid",
          reference_id: `cus_${faker.string.alphanumeric(14)}/${paymentSourceId}`,
        },
        primary_payment_source_id: paymentSourceId,
        billing_address: billingAddress,
        business_entity_id: businessEntityId,
        promotional_credits: 0n,
        refundable_credits: 0n,
        excess_payments: 0n,
        unbilled_charges: 0n,
        preferred_currency_code: "USD",
        resource_version: lastInvoice,
        custom_fields: new Map([["cf_industry", faker.helpers.arrayElement(industries)]]),
        _af_deleted: false,
      },
    ],
    payment_sources: [
      {
        id: paymentSourceId,
        customer_id: customerId,
        type: "card",
        reference_id: `cus_${faker.string.alphanumeric(14)}/card_${faker.string.alphanumeric(14)}`,
        status: "valid",
        gateway: "stripe",
        gateway_account_id: "gw_northwind_stripe",
        created_at: signedUp,
        updated_at: signedUp,
        resource_version: signedUp,
        business_entity_id: businessEntityId,
        card: {
          first_name: firstName,
          last_name: lastName,
          iin: "424242",
          last4,
          brand,
          funding_type: "credit",
          expiry_month: faker.number.int({ min: 1, max: 12 }),
          expiry_year: now.getUTCFullYear() + faker.number.int({ min: 1, max: 4 }),
          masked_number: `************${last4}`,
        },
        _af_deleted: false,
      },
    ],
    subscriptions: [
      {
        id: subscriptionId,
        customer_id: customerId,
        currency_code: "USD",
        status,
        billing_period: 1,
        billing_period_unit: "month",
        created_at: signedUp,
        started_at: signedUp,
        activated_at: signedUp,
        current_term_start: lastInvoice,
        current_term_end: addDays(lastInvoice, 30),
        next_billing_at: status === "active" ? addDays(lastInvoice, 30) : undefined,
        cancelled_at: status === "cancelled" ? cancelledAt : undefined,
        cancel_reason_code: status === "cancelled" ? "Too expensive" : undefined,
        updated_at: cancelledAt && cancelledAt <= now ? cancelledAt : lastInvoice,
        resource_version: cancelledAt && cancelledAt <= now ? cancelledAt : lastInvoice,
        has_scheduled_changes: false,
        has_scheduled_advance_invoices: false,
        due_invoices_count: unpaid ? 1 : 0,
        mrr: status === "active" ? BigInt(planCents + seats * seatPrice) : 0n,
        decommissioned: false,
        channel: "web",
        business_entity_id: businessEntityId,
        subscription_items: [
          {
            item_price_id: priceId(planItem),
            item_type: "plan",
            quantity: 1,
            unit_price: BigInt(planCents),
            amount: BigInt(planCents),
            free_quantity: 0,
          },
          ...(seats > 0
            ? [
                {
                  item_price_id: priceId(seatsAddon),
                  item_type: "addon",
                  quantity: seats,
                  unit_price: BigInt(seatPrice),
                  amount: BigInt(seatPrice * seats),
                },
              ]
            : []),
          {
            item_price_id: priceId(apiCallsAddon),
            item_type: "addon",
            unit_price: BigInt(apiCallsPrice),
          },
        ],
        coupons: coupon
          ? [{ coupon_id: coupon[0], applied_count: Math.min(3, invoices.length) }]
          : [],
        custom_fields: noCustomFields,
        _af_deleted: false,
      },
    ],
    invoices: invoices.map((invoice, month) => {
      const paid = !(invoice.failed && month === invoices.length - 1 && status === "active");
      return {
        id: invoice.id,
        customer_id: customerId,
        subscription_id: subscriptionId,
        recurring: true,
        status: paid ? "paid" : "payment_due",
        date: invoice.date,
        due_date: invoice.date,
        net_term_days: 0,
        price_type: "tax_exclusive",
        currency_code: "USD",
        sub_total: invoice.subTotal,
        tax: invoice.tax,
        total: invoice.total,
        amount_paid: paid ? invoice.total : 0n,
        amount_due: paid ? 0n : invoice.total,
        amount_adjusted: 0n,
        credits_applied: 0n,
        write_off_amount: 0n,
        paid_at: paid ? invoice.paidAt : undefined,
        dunning_status: paid ? undefined : "in_progress",
        updated_at: invoice.paidAt,
        resource_version: invoice.paidAt,
        first_invoice: month === 0,
        term_finalized: true,
        is_gifted: false,
        generated_at: invoice.date,
        channel: "web",
        business_entity_id: businessEntityId,
        line_items: invoice.lines,
        discounts:
          invoice.discount > 0n && coupon
            ? [
                {
                  amount: invoice.discount,
                  description: coupon[1],
                  entity_type: "document_level_coupon",
                  entity_id: coupon[0],
                },
              ]
            : [],
        taxes: [{ name: "Sales tax", amount: invoice.tax, description: "Sales tax @ 8.25%" }],
        linked_payments: paid
          ? [
              {
                txn_id: invoice.txnId,
                applied_amount: invoice.total,
                applied_at: invoice.paidAt,
                txn_status: "success",
                txn_date: invoice.paidAt,
                txn_amount: invoice.total,
              },
            ]
          : [],
        billing_address: billingAddress,
        custom_fields: noCustomFields,
        _af_deleted: false,
      };
    }),
    transactions: invoices.flatMap((invoice, month) => {
      const paid = !(invoice.failed && month === invoices.length - 1 && status === "active");
      return paid
        ? [
            {
              id: invoice.txnId,
              customer_id: customerId,
              subscription_id: subscriptionId,
              payment_source_id: paymentSourceId,
              payment_method: "card",
              gateway: "stripe",
              gateway_account_id: "gw_northwind_stripe",
              type: "payment",
              date: invoice.paidAt,
              settled_at: invoice.paidAt,
              currency_code: "USD",
              amount: invoice.total,
              id_at_gateway: `ch_${faker.string.alphanumeric(24)}`,
              status: "success",
              masked_card_number: `************${last4}`,
              iin: "424242",
              last4,
              updated_at: invoice.paidAt,
              resource_version: invoice.paidAt,
              business_entity_id: businessEntityId,
              linked_invoices: [
                {
                  invoice_id: invoice.id,
                  applied_amount: invoice.total,
                  applied_at: invoice.paidAt,
                  invoice_date: invoice.date,
                  invoice_total: invoice.total,
                  invoice_status: "paid",
                },
              ],
              custom_fields: noCustomFields,
              _af_deleted: false,
            },
          ]
        : [];
    }),
    usages: invoices.map((invoice) => ({
      id: `usage_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
      usage_date: addDays(invoice.date, -1),
      subscription_id: subscriptionId,
      item_price_id: priceId(apiCallsAddon),
      invoice_id: invoice.id,
      line_item_id: `li_${invoice.id}_api`,
      quantity: String(invoice.usage),
      source: "api",
      created_at: addDays(invoice.date, -1),
      updated_at: invoice.date,
      resource_version: invoice.date,
    })),
    events: [
      event("customer_created", signedUp, { customer: { id: customerId } }),
      event("subscription_created", signedUp, {
        subscription: { id: subscriptionId, customer_id: customerId, status: "active" },
      }),
      ...invoices.flatMap((invoice) => [
        event("invoice_generated", invoice.date, {
          invoice: { id: invoice.id, customer_id: customerId, total: Number(invoice.total) },
        }),
        event(invoice.failed ? "payment_failed" : "payment_succeeded", invoice.paidAt, {
          transaction: { id: invoice.txnId, amount: Number(invoice.total) },
        }),
      ]),
      ...(status === "cancelled" && cancelledAt
        ? [
            event("subscription_cancelled", cancelledAt, {
              subscription: { id: subscriptionId, status: "cancelled" },
            }),
          ]
        : []),
    ],
  };

  const readAt = now;
  const first = invoices[0];

  // Rarer records go to every n-th customer, so any demo size has some.
  let credit_notes: GroupRows["credit_notes"] = [];
  let quotes: GroupRows["quotes"] = [];
  let orders: GroupRows["orders"] = [];
  let promotional_credits: GroupRows["promotional_credits"] = [];
  let comments: GroupRows["comments"] = [];
  let unbilled_charges: GroupRows["unbilled_charges"] = [];
  let gifts: GroupRows["gifts"] = [];
  let omnichannel_subscriptions: GroupRows["omnichannel_subscriptions"] = [];
  let einvoices: GroupRows["einvoices"] = [];
  let disputes: GroupRows["disputes"] = [];
  let payment_schedules: GroupRows["payment_schedules"] = [];
  if (index % 5 === 1 && first) {
    const refund = first.total / 2n;
    credit_notes = [
      {
        id: `CN-${10000 + index}`,
        customer_id: customerId,
        subscription_id: subscriptionId,
        reference_invoice_id: first.id,
        type: "refundable",
        reason_code: "service_unsatisfactory",
        status: "refunded",
        date: addDays(first.date, 5),
        price_type: "tax_exclusive",
        currency_code: "USD",
        total: refund,
        amount_allocated: 0n,
        amount_refunded: refund,
        amount_available: 0n,
        refunded_at: addDays(first.date, 5),
        sub_total: refund,
        updated_at: addDays(first.date, 5),
        resource_version: addDays(first.date, 5),
        channel: "web",
        business_entity_id: businessEntityId,
        custom_fields: noCustomFields,
        _af_deleted: false,
      },
    ];
  }
  if (index % 4 === 2) {
    quotes = [
      {
        id: `Q-${1000 + index}`,
        name: `${company} upgrade`,
        customer_id: customerId,
        subscription_id: subscriptionId,
        status: faker.helpers.arrayElement(["open", "accepted", "declined"]),
        operation_type: "change_subscription",
        price_type: "tax_exclusive",
        currency_code: "USD",
        date: lastInvoice,
        valid_till: addDays(lastInvoice, 30),
        sub_total: BigInt(plans[2][2]),
        total: BigInt(plans[2][2]),
        updated_at: lastInvoice,
        resource_version: lastInvoice,
        business_entity_id: businessEntityId,
        custom_fields: noCustomFields,
        _af_deleted: false,
      },
    ];
  }
  if (index % 10 === 3 && first) {
    orders = [
      {
        id: `ord_${10000 + index}`,
        document_number: `ORD-${10000 + index}`,
        invoice_id: first.id,
        subscription_id: subscriptionId,
        customer_id: customerId,
        status: "delivered",
        order_type: "system_generated",
        price_type: "tax_exclusive",
        order_date: first.date,
        shipping_date: addDays(first.date, 2),
        delivered_at: addDays(first.date, 5),
        created_at: first.date,
        is_resent: false,
        currency_code: "USD",
        updated_at: addDays(first.date, 5),
        resource_version: addDays(first.date, 5),
        business_entity_id: businessEntityId,
        custom_fields: noCustomFields,
        _af_deleted: false,
      },
    ];
  }
  if (index % 5 === 4) {
    promotional_credits = [
      {
        id: `pc_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
        customer_id: customerId,
        type: "increment",
        amount: 2000n,
        currency_code: "USD",
        description: "Referral reward",
        credit_type: "referral_rewards",
        closing_balance: 2000n,
        created_at: addDays(signedUp, 10),
        business_entity_id: businessEntityId,
      },
    ];
  }
  if (index % 6 === 0) {
    comments = [
      {
        id: `cmt_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
        entity_type: "customer",
        entity_id: customerId,
        added_by: "billing@northwind.example",
        notes: faker.helpers.arrayElement([
          "Asked for an annual plan quote.",
          "Card expired last month, sent a reminder.",
          "Moved to Growth after the trial.",
        ]),
        type: "user",
        created_at: addDays(signedUp, 3),
        business_entity_id: businessEntityId,
        readAt,
      },
    ];
  }
  if (index % 7 === 2 && status === "active") {
    unbilled_charges = [
      {
        id: `li_unbilled_${index}`,
        customer_id: customerId,
        subscription_id: subscriptionId,
        date_from: lastInvoice,
        date_to: addDays(lastInvoice, 30),
        unit_amount: BigInt(seatPrice),
        pricing_model: "per_unit",
        quantity: 2,
        amount: BigInt(seatPrice * 2),
        currency_code: "USD",
        discount_amount: 0n,
        description: "Extra seats",
        entity_type: "addon_item_price",
        entity_id: priceId(seatsAddon),
        is_voided: false,
        created_at: lastInvoice,
        updated_at: lastInvoice,
        business_entity_id: businessEntityId,
        readAt,
      },
    ];
  }
  if (index % 20 === 5) {
    gifts = [
      {
        id: `gift_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
        status: "claimed",
        scheduled_at: signedUp,
        auto_claim: false,
        no_expiry: true,
        updated_at: signedUp,
        resource_version: signedUp,
        gifter: { customer_id: customerId, invoice_id: first?.id, note: "Happy birthday!" },
        gift_receiver: {
          customer_id: `${customerId}R`,
          subscription_id: `${subscriptionId}G`,
          first_name: faker.person.firstName(),
          last_name: lastName,
          email: faker.internet.exampleEmail().toLowerCase(),
        },
        readAt,
      },
    ];
  }
  if (index % 15 === 7) {
    omnichannel_subscriptions = [
      {
        id: `osub_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
        id_at_source: faker.string.numeric(15),
        app_id: "com.northwind.analytics",
        source: "apple_app_store",
        customer_id: customerId,
        created_at: signedUp,
        purchased_at: signedUp,
        updated_at: lastInvoice,
        resource_version: lastInvoice,
        omnichannel_subscription_items: [
          {
            id: `osi_${faker.string.alphanumeric(14)}`,
            item_id_at_source: "northwind.mobile.monthly",
            status: "active",
            auto_renew_status: "on",
            current_term_start: lastInvoice,
            current_term_end: addDays(lastInvoice, 30),
            has_scheduled_changes: false,
            updated_at: lastInvoice,
          },
        ],
        custom_fields: noCustomFields,
      },
    ];
  }
  if (index % 8 === 3 && first) {
    einvoices = [
      {
        id: `einv_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
        entity_type: "invoice",
        entity_id: first.id,
        reference_number: `INV-${first.id}`,
        status: "success",
        created_at: first.date,
        updated_at: first.date,
        resource_version: first.date,
        business_entity_id: businessEntityId,
        _af_deleted: false,
      },
    ];
  }
  if (index % 25 === 9 && first) {
    disputes = [
      {
        id: `dsp_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
        customer_id: customerId,
        transaction_id: first.txnId,
        gateway_account_id: "gw_northwind_stripe",
        id_at_gateway: `dp_${faker.string.alphanumeric(24)}`,
        currency_code: "USD",
        amount: first.total,
        reason: "fraudulent",
        status: "lost",
        type: "chargeback",
        is_partial_dispute: false,
        created_at: addDays(first.date, 20),
        updated_at: addDays(first.date, 45),
        resource_version: addDays(first.date, 45),
        readAt,
      },
    ];
  }
  if (index % 12 === 4 && first) {
    const half = first.total / 2n;
    payment_schedules = [
      {
        id: `ps_${faker.string.alphanumeric({ length: 17, casing: "mixed" })}`,
        scheme_id: "two-installments",
        entity_type: "invoice",
        entity_id: first.id,
        amount: first.total,
        currency_code: "USD",
        created_at: first.date,
        updated_at: addDays(first.date, 30),
        resource_version: addDays(first.date, 30),
        schedule_entries: [
          { id: "pse_1", date: first.date, amount: half, scheduled_amount: half, status: "paid" },
          {
            id: "pse_2",
            date: addDays(first.date, 30),
            amount: first.total - half,
            scheduled_amount: first.total - half,
            status: "paid",
          },
        ],
      },
    ];
  }
  return {
    ...rows,
    promotional_credits,
    comments,
    unbilled_charges,
    gifts,
    omnichannel_subscriptions,
    credit_notes,
    einvoices,
    quotes,
    orders,
    disputes,
    payment_schedules,
  };
};
