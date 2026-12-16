import type { Demo } from "@useairfoil/connector-kit";

import {
  accountId,
  clock,
  contactRef,
  contacts,
  customers,
  id,
  items,
  kinds,
  purchasesTax,
  regionCategoryId,
  regions,
  round,
  salesTax,
  suppliers,
  users,
  vatRate,
} from "./shared";

const supplierLines = [
  ["Electricity", "429", 160],
  ["Taxi to client site", "429", 38],
  ["Office security, monthly", "429", 120],
  ["Paper and toner", "461", 74],
  ["Social ads campaign", "400", 450],
  ["Fibre broadband", "489", 62],
] as const;

/**
 * One group is one document on one day, going back from today: three sales
 * invoices for every supplier bill. Older ones are paid, newer ones may still
 * be open. Each has its history and, for bills, the receipt.
 */
export const invoiceRows = (index: number, context: Demo.DemoContext) => {
  const { faker } = context;
  const { daysAgo, hoursFrom } = clock(context);
  const isBill = index % 4 === 3;
  const contact = isBill
    ? suppliers[index % suppliers.length]
    : customers[faker.number.int({ max: customers.length - 1 })];
  const date = daysAgo(index);
  const due = daysAgo(index - 30);
  const invoiceId = id(kinds.invoice, index);
  const region = regions[index % regions.length];
  const supplierLine = supplierLines[(index >> 2) % supplierLines.length];

  const lines = isBill
    ? [supplierLine].map(([description, code, price]) => ({
        Description: `${description} - ${contacts[contact][0]}`,
        Quantity: 1,
        UnitAmount: price,
        AccountCode: code,
        AccountID: accountId(code),
        TaxType: purchasesTax,
        TaxAmount: round(price * vatRate),
        LineAmount: price,
      }))
    : faker.helpers.arrayElements(items, { min: 1, max: 3 }).map(([code, name, price]) => {
        const quantity = code === "DESIGN-HR" ? faker.number.int({ min: 2, max: 24 }) : 1;
        return {
          Description: name,
          Quantity: quantity,
          UnitAmount: price,
          ItemCode: code,
          AccountCode: "200",
          AccountID: accountId("200"),
          TaxType: salesTax,
          TaxAmount: round(price * quantity * vatRate),
          LineAmount: price * quantity,
        };
      });
  const lineItems = lines.map((line, n) => ({
    ...line,
    LineItemID: id(kinds.line, index * 4 + n),
    Tracking: [
      {
        TrackingCategoryID: regionCategoryId,
        TrackingOptionID: region[1],
        Name: "Region",
        Option: region[0],
      },
    ],
  }));
  const subTotal = round(lineItems.reduce((sum, line) => sum + line.LineAmount, 0));
  const totalTax = round(lineItems.reduce((sum, line) => sum + line.TaxAmount, 0));
  const total = round(subTotal + totalTax);

  const paid = index > 30 ? faker.number.float() < 0.92 : faker.number.float() < 0.35;
  const paidOn = daysAgo(Math.max(0, index - faker.number.int({ min: 3, max: 35 })));
  const paymentId = id(kinds.payment, index);
  const updated = hoursFrom(paid ? paidOn : date, 10);
  const readAt = context.now;
  const user = users[index % users.length];
  const userName = `${user[0]} ${user[1]}`;

  const invoice = {
    InvoiceID: invoiceId,
    Type: isBill ? "ACCPAY" : "ACCREC",
    InvoiceNumber: isBill ? undefined : `INV-${String(100_000 - index).padStart(6, "0")}`,
    Reference: isBill
      ? `${contacts[contact][0].split(" ")[0].toUpperCase()}-${7000 + index}`
      : `PO ${4100 + index}`,
    Status: paid ? "PAID" : "AUTHORISED",
    Contact: contactRef(contact),
    Date: date,
    DueDate: due,
    LineAmountTypes: "Exclusive",
    LineItems: lineItems,
    CurrencyCode: "GBP",
    CurrencyRate: 1,
    SubTotal: subTotal,
    TotalTax: totalTax,
    Total: total,
    AmountDue: paid ? 0 : total,
    AmountPaid: paid ? total : 0,
    AmountCredited: 0,
    SentToContact: !isBill,
    HasAttachments: isBill,
    Payments: paid ? [{ PaymentID: paymentId, Date: paidOn, Amount: total }] : [],
    ...(paid ? { FullyPaidOnDate: paidOn } : {}),
    UpdatedDateUTC: updated,
    readAt,
  };

  const payment = {
    PaymentID: paymentId,
    PaymentType: isBill ? "ACCPAYPAYMENT" : "ACCRECPAYMENT",
    Status: "AUTHORISED",
    Date: paidOn,
    Amount: total,
    BankAmount: total,
    CurrencyRate: 1,
    Reference: invoice.Reference,
    IsReconciled: index > 7,
    Invoice: {
      InvoiceID: invoiceId,
      InvoiceNumber: invoice.InvoiceNumber,
      Type: invoice.Type,
    },
    Account: { AccountID: accountId("090"), Code: "090" },
    HasAccount: false,
    UpdatedDateUTC: updated,
    readAt,
  };

  const action = (Changes: string, Details: string, at: Date) => ({
    Changes,
    Details,
    at,
  });
  const kind = isBill ? "Bill" : "Invoice";
  const history = [
    action("Created", `${kind} created.`, hoursFrom(date, 9)),
    action("Approved", `${kind} approved.`, hoursFrom(date, 9.5)),
    ...(isBill
      ? []
      : [action("Sent", `Invoice sent to ${contacts[contact][0]}.`, hoursFrom(date, 10))]),
    ...(paid ? [action("Paid", `Payment received for ${total.toFixed(2)}.`, updated)] : []),
  ].map(({ Changes, Details, at }, position) => ({
    id: `Invoices|${invoiceId}|${position}`,
    recordType: "Invoices",
    recordID: invoiceId,
    Changes,
    Details,
    User: userName,
    DateUTC: at,
    readAt,
  }));

  return {
    invoices: [invoice],
    payments: paid ? [payment] : [],
    history,
    attachments: isBill
      ? [
          {
            AttachmentID: id(kinds.attachment, index),
            FileName: `receipt-${invoice.Reference}.pdf`,
            Url: `https://api.xero.com/api.xro/2.0/Invoices/${invoiceId}/Attachments/receipt-${invoice.Reference}.pdf`,
            MimeType: "application/pdf",
            ContentLength: faker.number.int({ min: 40_000, max: 400_000 }),
            IncludeOnline: false,
            recordType: "Invoices",
            recordID: invoiceId,
            readAt,
          },
        ]
      : [],
  };
};
