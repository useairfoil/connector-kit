import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { DotNetDate, field, Optional, readAt } from "./shared";

export const AddressSchema = Schema.Struct({
  AddressType: field(Optional(Schema.String), "`POBOX` (postal) or `STREET`."),
  AddressLine1: field(Optional(Schema.String), "Line 1."),
  AddressLine2: field(Optional(Schema.String), "Line 2."),
  AddressLine3: field(Optional(Schema.String), "Line 3."),
  AddressLine4: field(Optional(Schema.String), "Line 4."),
  City: field(Optional(Schema.String), "City."),
  Region: field(Optional(Schema.String), "Region or state."),
  PostalCode: field(Optional(Schema.String), "Postal code."),
  Country: field(Optional(Schema.String), "Country."),
  AttentionTo: field(Optional(Schema.String), "Attention to."),
});

export const PhoneSchema = Schema.Struct({
  PhoneType: field(Optional(Schema.String), "`DEFAULT`, `DDI`, `MOBILE` or `FAX`."),
  PhoneNumber: field(Optional(Schema.String), "Number."),
  PhoneAreaCode: field(Optional(Schema.String), "Area code."),
  PhoneCountryCode: field(Optional(Schema.String), "Country code."),
});

const ContactPersonSchema = Schema.Struct({
  FirstName: field(Optional(Schema.String), "First name."),
  LastName: field(Optional(Schema.String), "Last name."),
  EmailAddress: field(Optional(Schema.String), "Email."),
  IncludeInEmails: field(Optional(Schema.Boolean), "Whether Xero copies them on emails."),
});

const DefaultTrackingSchema = Schema.Struct({
  TrackingCategoryName: field(Optional(Schema.String), "Tracking category name."),
  TrackingOptionName: field(Optional(Schema.String), "Tracking option name."),
});

const TermSchema = Schema.Struct({
  Day: field(Optional(Schema.Finite), "Day number."),
  Type: field(
    Optional(Schema.String),
    "`DAYSAFTERBILLDATE`, `DAYSAFTERBILLMONTH`, `OFCURRENTMONTH` or `OFFOLLOWINGMONTH`.",
  ),
});

const OwedSchema = Schema.Struct({
  Outstanding: field(Optional(Schema.Finite), "Amount outstanding."),
  Overdue: field(Optional(Schema.Finite), "Amount overdue."),
});

export const ContactFields = {
  ContactID: field(Schema.String, "Contact ID."),
  ContactNumber: field(Optional(Schema.String), "Number set through the API."),
  AccountNumber: field(Optional(Schema.String), "Account number set by the user."),
  ContactStatus: field(Optional(Schema.String), "`ACTIVE` or `ARCHIVED`."),
  MergedToContactID: field(Optional(Schema.String), "Contact this one was merged into."),
  Name: field(Optional(Schema.String), "Name of the person or business."),
  FirstName: field(Optional(Schema.String), "First name of the contact person."),
  LastName: field(Optional(Schema.String), "Last name of the contact person."),
  CompanyNumber: field(Optional(Schema.String), "Company registration number."),
  EmailAddress: field(Optional(Schema.String), "Email of the contact person."),
  Website: field(Optional(Schema.String), "Website."),
  ContactPersons: field(Optional(Schema.Array(ContactPersonSchema)), "Other people."),
  BankAccountDetails: field(Optional(Schema.String), "Bank account of the contact."),
  TaxNumber: field(Optional(Schema.String), "Tax number, such as an ABN, GST or VAT number."),
  TaxNumberType: field(Optional(Schema.String), "Kind of tax number."),
  AccountsReceivableTaxType: field(Optional(Schema.String), "Default sales tax type."),
  AccountsPayableTaxType: field(Optional(Schema.String), "Default purchases tax type."),
  Addresses: field(Optional(Schema.Array(AddressSchema)), "Addresses."),
  Phones: field(Optional(Schema.Array(PhoneSchema)), "Phone numbers."),
  IsSupplier: field(Optional(Schema.Boolean), "Whether it has bills."),
  IsCustomer: field(Optional(Schema.Boolean), "Whether it has sales invoices."),
  SalesDefaultLineAmountType: field(Optional(Schema.String), "Default sales line amount type."),
  PurchasesDefaultLineAmountType: field(
    Optional(Schema.String),
    "Default purchases line amount type.",
  ),
  DefaultCurrency: field(Optional(Schema.String), "Default currency."),
  XeroNetworkKey: field(Optional(Schema.String), "Xero network key."),
  SalesDefaultAccountCode: field(Optional(Schema.String), "Default sales account code."),
  PurchasesDefaultAccountCode: field(Optional(Schema.String), "Default purchases account code."),
  SalesTrackingCategories: field(
    Optional(Schema.Array(DefaultTrackingSchema)),
    "Default sales tracking.",
  ),
  PurchasesTrackingCategories: field(
    Optional(Schema.Array(DefaultTrackingSchema)),
    "Default purchases tracking.",
  ),
  PaymentTerms: field(
    Optional(Schema.Struct({ Bills: Optional(TermSchema), Sales: Optional(TermSchema) })),
    "Default payment terms for bills and sales.",
  ),
  ContactGroups: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          ContactGroupID: field(Schema.String, "ID in `contact_groups`."),
          Name: field(Optional(Schema.String), "Group name."),
        }),
      ),
    ),
    "Groups it is in.",
  ),
  BrandingTheme: field(
    Optional(
      Schema.Struct({
        BrandingThemeID: field(Optional(Schema.String), "ID in `branding_themes`."),
      }),
    ),
    "Default branding theme.",
  ),
  BatchPayments: field(
    Optional(
      Schema.Struct({
        BankAccountNumber: field(Optional(Schema.String), "Bank account for batch payments."),
        BankAccountName: field(Optional(Schema.String), "Bank account name."),
        Details: field(Optional(Schema.String), "Reference sent to the bank."),
        Code: field(Optional(Schema.String), "NZ code."),
        Reference: field(Optional(Schema.String), "NZ reference."),
      }),
    ),
    "Batch payment details.",
  ),
  Discount: field(Optional(Schema.Finite), "Default discount, in percent."),
  Balances: field(
    Optional(
      Schema.Struct({
        AccountsReceivable: field(Optional(OwedSchema), "What the contact owes the org."),
        AccountsPayable: field(Optional(OwedSchema), "What the org owes the contact."),
      }),
    ),
    "Balances. Changes here don't move `UpdatedDateUTC`.",
  ),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const ContactSchema = Schema.Struct({
  ...ContactFields,
  readAt,
  _af_deleted: field(
    Schema.optional(Schema.Boolean),
    "`true` when the contact is under a GDPR erasure request.",
  ),
})
  .annotate({ description: "Contacts: customers and suppliers, archived ones too." })
  .pipe(Iceberg.identifier("ContactID"));
