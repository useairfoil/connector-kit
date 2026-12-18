import * as Iceberg from "@useairfoil/connector-kit/iceberg";
import { Schema } from "effect";

import { AddressSchema, PhoneSchema } from "./contacts";
import { DotNetDate, field, Optional, snapshotReadAt } from "./shared";

const deleted = (what: string) =>
  field(Schema.optional(Schema.Boolean), `\`true\` when the ${what} was deleted.`);

export const OrganisationFields = {
  OrganisationID: field(Schema.String, "Organisation ID."),
  Name: field(Optional(Schema.String), "Display name."),
  LegalName: field(Optional(Schema.String), "Legal name."),
  ShortCode: field(Optional(Schema.String), "Short code used in Xero links."),
  Version: field(Optional(Schema.String), "Xero version, such as `AU` or `GLOBAL`."),
  OrganisationType: field(Optional(Schema.String), "Type, such as `COMPANY`."),
  OrganisationEntityType: field(Optional(Schema.String), "Legal entity type."),
  OrganisationStatus: field(Optional(Schema.String), "Status, such as `ACTIVE`."),
  Class: field(Optional(Schema.String), "Subscription class, such as `STANDARD` or `DEMO`."),
  Edition: field(Optional(Schema.String), "`BUSINESS` or `PARTNER`."),
  IsDemoCompany: field(Optional(Schema.Boolean), "Whether it is a demo company."),
  BaseCurrency: field(Optional(Schema.String), "Base currency."),
  CountryCode: field(Optional(Schema.String), "Country code."),
  Timezone: field(Optional(Schema.String), "Timezone."),
  PaysTax: field(Optional(Schema.Boolean), "Whether it is registered for tax."),
  TaxNumber: field(Optional(Schema.String), "Tax number, such as an ABN."),
  TaxNumberName: field(Optional(Schema.String), "Name of the tax number, such as `ABN`."),
  SalesTaxBasis: field(Optional(Schema.String), "Sales tax basis, such as `ACCRUALS`."),
  SalesTaxPeriod: field(Optional(Schema.String), "Sales tax period, such as `QUARTERLY`."),
  DefaultSalesTax: field(Optional(Schema.String), "Default sales tax setting."),
  DefaultPurchasesTax: field(Optional(Schema.String), "Default purchases tax setting."),
  FinancialYearEndDay: field(Optional(Schema.Finite), "Day the financial year ends."),
  FinancialYearEndMonth: field(Optional(Schema.Finite), "Month the financial year ends."),
  PeriodLockDate: field(Optional(DotNetDate), "Lock date for everyone but advisers."),
  EndOfYearLockDate: field(Optional(DotNetDate), "Lock date for everyone."),
  LineOfBusiness: field(Optional(Schema.String), "Line of business."),
  RegistrationNumber: field(Optional(Schema.String), "Company registration number."),
  Addresses: field(Optional(Schema.Array(AddressSchema)), "Addresses."),
  Phones: field(Optional(Schema.Array(PhoneSchema)), "Phone numbers."),
  CreatedDateUTC: field(Optional(DotNetDate), "Time the organisation was created."),
};

export const OrganisationSchema = Schema.Struct({
  ...OrganisationFields,
  InvoiceRemindersEnabled: field(Optional(Schema.Boolean), "Whether invoice reminders are on."),
  readAt: snapshotReadAt,
})
  .annotate({ description: "The organisation's settings, one row." })
  .pipe(Iceberg.identifier("OrganisationID"));

export const AccountFields = {
  AccountID: field(Schema.String, "Account ID."),
  Code: field(Optional(Schema.String), "Account code."),
  Name: field(Optional(Schema.String), "Name."),
  Description: field(Optional(Schema.String), "Description."),
  Type: field(Optional(Schema.String), "Type, such as `BANK`, `REVENUE` or `EXPENSE`."),
  Class: field(Optional(Schema.String), "`ASSET`, `EQUITY`, `EXPENSE`, `LIABILITY` or `REVENUE`."),
  Status: field(Optional(Schema.String), "`ACTIVE`, `ARCHIVED` or `DELETED`."),
  TaxType: field(Optional(Schema.String), "Default tax type."),
  SystemAccount: field(Optional(Schema.String), "System account kind, such as `DEBTORS`."),
  BankAccountNumber: field(Optional(Schema.String), "Bank account number, for bank accounts."),
  BankAccountType: field(Optional(Schema.String), "Bank account type, such as `BANK`."),
  CurrencyCode: field(Optional(Schema.String), "Currency of a bank account."),
  ReportingCode: field(Optional(Schema.String), "Reporting code."),
  ReportingCodeName: field(Optional(Schema.String), "Reporting code name."),
  EnablePaymentsToAccount: field(Optional(Schema.Boolean), "Whether payments can go to it."),
  ShowInExpenseClaims: field(Optional(Schema.Boolean), "Whether expense claims can use it."),
  AddToWatchlist: field(Optional(Schema.Boolean), "Whether it is on the dashboard watchlist."),
  HasAttachments: field(Optional(Schema.Boolean), "Whether it has attachments."),
  CreatedDateUTC: field(Optional(DotNetDate), "Time it was created."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const AccountSchema = Schema.Struct({ ...AccountFields, readAt: snapshotReadAt })
  .annotate({ description: "Chart of accounts, archived accounts too." })
  .pipe(Iceberg.identifier("AccountID"));

export const TaxRateFields = {
  TaxType: field(Schema.String, "Tax type code, used on lines."),
  Name: field(Optional(Schema.String), "Name."),
  ReportTaxType: field(Optional(Schema.String), "Tax type used on tax reports."),
  Status: field(Optional(Schema.String), "`ACTIVE`, `DELETED`, `ARCHIVED` or `PENDING`."),
  DisplayTaxRate: field(Optional(Schema.Finite), "Rate shown in Xero, in percent."),
  EffectiveRate: field(Optional(Schema.Finite), "Effective rate, in percent."),
  CanApplyToAssets: field(Optional(Schema.Boolean), "Whether asset accounts can use it."),
  CanApplyToEquity: field(Optional(Schema.Boolean), "Whether equity accounts can use it."),
  CanApplyToExpenses: field(Optional(Schema.Boolean), "Whether expense accounts can use it."),
  CanApplyToLiabilities: field(Optional(Schema.Boolean), "Whether liability accounts can use it."),
  CanApplyToRevenue: field(Optional(Schema.Boolean), "Whether revenue accounts can use it."),
  TaxComponents: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          Name: field(Optional(Schema.String), "Name."),
          Rate: field(Optional(Schema.Finite), "Rate, in percent."),
          IsCompound: field(Optional(Schema.Boolean), "Whether it is compound."),
          IsNonRecoverable: field(Optional(Schema.Boolean), "Whether it can't be recovered."),
        }),
      ),
    ),
    "Parts of the rate.",
  ),
};

export const TaxRateSchema = Schema.Struct({
  ...TaxRateFields,
  readAt: snapshotReadAt,
  _af_deleted: deleted("tax rate"),
})
  .annotate({ description: "Tax rates and their components." })
  .pipe(Iceberg.identifier("TaxType"));

export const TrackingCategoryFields = {
  TrackingCategoryID: field(Schema.String, "Tracking category ID."),
  Name: field(Optional(Schema.String), "Name."),
  Status: field(Optional(Schema.String), "`ACTIVE`, `ARCHIVED` or `DELETED`."),
  Options: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          TrackingOptionID: field(Schema.String, "Option ID."),
          Name: field(Optional(Schema.String), "Name."),
          Status: field(Optional(Schema.String), "`ACTIVE`, `ARCHIVED` or `DELETED`."),
        }),
      ),
    ),
    "Options of the category.",
  ),
};

export const TrackingCategorySchema = Schema.Struct({
  ...TrackingCategoryFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "Tracking categories with their options, archived ones too." })
  .pipe(Iceberg.identifier("TrackingCategoryID"));

export const CurrencyFields = {
  Code: field(Schema.String, "Currency code."),
  Description: field(Optional(Schema.String), "Name."),
};

export const CurrencySchema = Schema.Struct({ ...CurrencyFields, readAt: snapshotReadAt })
  .annotate({ description: "Currencies turned on for the organisation." })
  .pipe(Iceberg.identifier("Code"));

export const BrandingThemeFields = {
  BrandingThemeID: field(Schema.String, "Branding theme ID."),
  Name: field(Optional(Schema.String), "Name."),
  Type: field(Optional(Schema.String), "Type, such as `INVOICE`."),
  SortOrder: field(Optional(Schema.Finite), "Order in Xero."),
  LogoUrl: field(Optional(Schema.String), "Logo link."),
  CreatedDateUTC: field(Optional(DotNetDate), "Time it was created."),
};

export const BrandingThemeSchema = Schema.Struct({
  ...BrandingThemeFields,
  readAt: snapshotReadAt,
})
  .annotate({ description: "Branding themes for invoices and other documents." })
  .pipe(Iceberg.identifier("BrandingThemeID"));

export const UserFields = {
  UserID: field(Schema.String, "User ID in this organisation."),
  GlobalUserID: field(Optional(Schema.String), "User ID across Xero."),
  EmailAddress: field(Optional(Schema.String), "Email."),
  FirstName: field(Optional(Schema.String), "First name."),
  LastName: field(Optional(Schema.String), "Last name."),
  OrganisationRole: field(Optional(Schema.String), "Role, such as `ADMIN` or `STANDARD`."),
  IsSubscriber: field(Optional(Schema.Boolean), "Whether they pay the subscription."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const UserSchema = Schema.Struct({ ...UserFields, readAt: snapshotReadAt })
  .annotate({ description: "Xero users of the organisation." })
  .pipe(Iceberg.identifier("UserID"));

const ItemDetailsSchema = Schema.Struct({
  UnitPrice: field(Optional(Schema.Finite), "Price of one unit."),
  AccountCode: field(Optional(Schema.String), "Account code."),
  COGSAccountCode: field(Optional(Schema.String), "Cost of goods sold account code."),
  TaxType: field(Optional(Schema.String), "Tax type."),
});

export const ItemFields = {
  ItemID: field(Schema.String, "Item ID."),
  Code: field(Optional(Schema.String), "Item code, used on lines."),
  Name: field(Optional(Schema.String), "Name."),
  Description: field(Optional(Schema.String), "Sales description."),
  PurchaseDescription: field(Optional(Schema.String), "Purchase description."),
  IsSold: field(Optional(Schema.Boolean), "Whether it is sold."),
  IsPurchased: field(Optional(Schema.Boolean), "Whether it is bought."),
  IsTrackedAsInventory: field(Optional(Schema.Boolean), "Whether stock is tracked."),
  InventoryAssetAccountCode: field(Optional(Schema.String), "Inventory asset account code."),
  SalesDetails: field(Optional(ItemDetailsSchema), "Sales defaults."),
  PurchaseDetails: field(Optional(ItemDetailsSchema), "Purchase defaults."),
  TotalCostPool: field(Optional(Schema.Finite), "Value of stock on hand."),
  QuantityOnHand: field(Optional(Schema.Finite), "Stock on hand."),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const ItemSchema = Schema.Struct({ ...ItemFields, readAt: snapshotReadAt })
  .annotate({ description: "Products and services, with stock levels." })
  .pipe(Iceberg.identifier("ItemID"));

export const ContactGroupFields = {
  ContactGroupID: field(Schema.String, "Contact group ID."),
  Name: field(Optional(Schema.String), "Name."),
  Status: field(Optional(Schema.String), "`ACTIVE` or `DELETED`."),
};

export const ContactGroupSchema = Schema.Struct({
  ...ContactGroupFields,
  ContactIDs: field(Schema.Array(Schema.String), "IDs in `contacts` of the members."),
  readAt: snapshotReadAt,
  _af_deleted: deleted("group"),
})
  .annotate({ description: "Contact groups with their members." })
  .pipe(Iceberg.identifier("ContactGroupID"));

export const BudgetFields = {
  BudgetID: field(Schema.String, "Budget ID."),
  Type: field(Optional(Schema.String), "`OVERALL` or `TRACKING`."),
  Description: field(Optional(Schema.String), "Description."),
  Status: field(Optional(Schema.String), "Status, such as `APPROVED`."),
  CreatedIn: field(Optional(Schema.String), "Where it was made, such as `BUDGETS_MANAGER`."),
  BudgetLines: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          AccountID: field(Optional(Schema.String), "ID in `accounts`."),
          AccountCode: field(Optional(Schema.String), "Account code."),
          BudgetBalances: field(
            Optional(
              Schema.Array(
                Schema.Struct({
                  Period: field(Optional(Schema.String), "Month, such as `2026-08`."),
                  Amount: field(Optional(Schema.Finite), "Amount."),
                  UnitAmount: field(Optional(Schema.Finite), "Unit amount."),
                  Notes: field(Optional(Schema.String), "Notes."),
                }),
              ),
            ),
            "Amount per month.",
          ),
        }),
      ),
    ),
    "Budget per account.",
  ),
  Tracking: field(
    Optional(
      Schema.Array(
        Schema.Struct({
          TrackingCategoryID: field(Optional(Schema.String), "ID in `tracking_categories`."),
          TrackingOptionID: field(Optional(Schema.String), "Tracking option ID."),
          Name: field(Optional(Schema.String), "Category name."),
          Option: field(Optional(Schema.String), "Option name."),
        }),
      ),
    ),
    "Tracking option a tracking budget is for.",
  ),
  UpdatedDateUTC: field(Optional(DotNetDate), "Time Xero last changed it."),
};

export const BudgetSchema = Schema.Struct({ ...BudgetFields, readAt: snapshotReadAt })
  .annotate({ description: "Budgets with monthly amounts per account." })
  .pipe(Iceberg.identifier("BudgetID"));
