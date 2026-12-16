import { Schema } from "effect";

import { DotNetDate, field, Optional } from "./shared";

/** A contact as it appears inside a transaction: ID and name. */
export const ContactRefSchema = Schema.Struct({
  ContactID: field(Schema.String, "ID of the contact in `contacts`."),
  Name: field(Optional(Schema.String), "Name of the contact."),
});

export const TrackingSchema = Schema.Struct({
  TrackingCategoryID: field(
    Optional(Schema.String),
    "ID of the tracking category in `tracking_categories`.",
  ),
  TrackingOptionID: field(Optional(Schema.String), "ID of the tracking option."),
  Name: field(Optional(Schema.String), "Name of the tracking category."),
  Option: field(Optional(Schema.String), "Name of the tracking option."),
});

const TaxBreakdownSchema = Schema.Struct({
  TaxComponentId: field(Optional(Schema.String), "ID of the tax component."),
  Type: field(Optional(Schema.String), "Kind of tax, such as `STATE` or `COUNTY` (US sales tax)."),
  Name: field(Optional(Schema.String), "Name of the tax component."),
  TaxPercentage: field(Optional(Schema.Finite), "Tax rate, in percent."),
  TaxAmount: field(Optional(Schema.Finite), "Tax amount."),
  TaxableAmount: field(Optional(Schema.Finite), "Amount the tax applies to."),
  NonTaxableAmount: field(Optional(Schema.Finite), "Amount the tax does not apply to."),
  ExemptAmount: field(Optional(Schema.Finite), "Amount exempt from the tax."),
  StateAssignedNo: field(Optional(Schema.String), "Number the state gave the jurisdiction."),
  JurisdictionRegion: field(Optional(Schema.String), "Region of the tax jurisdiction."),
});

export const LineItemSchema = Schema.Struct({
  LineItemID: field(Optional(Schema.String), "ID of the line."),
  Description: field(Optional(Schema.String), "Description of the line."),
  Quantity: field(Optional(Schema.Finite), "Quantity."),
  UnitAmount: field(Optional(Schema.Finite), "Price of one unit."),
  ItemCode: field(Optional(Schema.String), "Code of the item in `items`, if any."),
  AccountCode: field(Optional(Schema.String), "Code of the account in `accounts`."),
  AccountID: field(Optional(Schema.String), "ID of the account in `accounts`."),
  TaxType: field(Optional(Schema.String), "Tax type, the `TaxType` of a row in `tax_rates`."),
  TaxAmount: field(Optional(Schema.Finite), "Tax on the line."),
  LineAmount: field(Optional(Schema.Finite), "Amount of the line, after discount."),
  DiscountRate: field(Optional(Schema.Finite), "Discount, in percent."),
  DiscountAmount: field(Optional(Schema.Finite), "Discount, as an amount."),
  RepeatingInvoiceID: field(
    Optional(Schema.String),
    "ID of the repeating invoice that made the line, if any.",
  ),
  Taxability: field(Optional(Schema.String), "US sales tax: whether the line is taxable."),
  SalesTaxCodeId: field(Optional(Schema.Finite), "US sales tax code."),
  Tracking: field(Optional(Schema.Array(TrackingSchema)), "Tracking options on the line."),
  TaxBreakdown: field(
    Optional(Schema.Array(TaxBreakdownSchema)),
    "US sales tax, split by jurisdiction.",
  ),
});

/** A payment as it appears inside a transaction. */
export const PaymentRefSchema = Schema.Struct({
  PaymentID: field(Schema.String, "ID of the payment in `payments`."),
  Date: field(Optional(DotNetDate), "Date of the payment."),
  Amount: field(Optional(Schema.Finite), "Amount of the payment."),
  Reference: field(Optional(Schema.String), "Reference of the payment."),
  CurrencyRate: field(Optional(Schema.Finite), "Exchange rate of the payment."),
});

/** Credit, prepayment or overpayment money applied to an invoice. */
export const AllocationSchema = Schema.Struct({
  AllocationID: field(Optional(Schema.String), "ID of the allocation."),
  Amount: field(Optional(Schema.Finite), "Amount allocated."),
  Date: field(Optional(DotNetDate), "Date of the allocation."),
  Invoice: field(
    Optional(Schema.Struct({ InvoiceID: field(Schema.String, "ID of the invoice.") })),
    "Invoice the money went to.",
  ),
  IsDeleted: field(Optional(Schema.Boolean), "Whether the allocation was removed."),
});

const appliedFields = {
  AppliedAmount: field(Optional(Schema.Finite), "Amount applied to this invoice."),
  Total: field(Optional(Schema.Finite), "Total of the document."),
};

export const CreditNoteRefSchema = Schema.Struct({
  CreditNoteID: field(Schema.String, "ID in `credit_notes`."),
  ...appliedFields,
});

export const PrepaymentRefSchema = Schema.Struct({
  PrepaymentID: field(Schema.String, "ID in `prepayments`."),
  ...appliedFields,
});

export const OverpaymentRefSchema = Schema.Struct({
  OverpaymentID: field(Schema.String, "ID in `overpayments`."),
  ...appliedFields,
});
