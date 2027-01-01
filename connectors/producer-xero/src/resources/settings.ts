import { Resource } from "@useairfoil/connector-kit";
import { Effect, Schema } from "effect";

import { list, type XeroClientService } from "../client/client";
import {
  AccountFields,
  AccountSchema,
  BrandingThemeFields,
  BrandingThemeSchema,
  BudgetFields,
  BudgetSchema,
  ContactGroupFields,
  ContactGroupSchema,
  CurrencyFields,
  CurrencySchema,
  ItemFields,
  ItemSchema,
  OrganisationFields,
  OrganisationSchema,
  TaxRateFields,
  TaxRateSchema,
  TrackingCategoryFields,
  TrackingCategorySchema,
  UserFields,
  UserSchema,
} from "../schemas/settings";
import { hourly, markDeleted, snapshot } from "./shared";

const path = (name: string) => `/api.xro/2.0/${name}`;

export const makeOrganisation = Effect.fnUntraced(function* (client: XeroClientService) {
  const read = Effect.all([
    list(client, "Organisations", Schema.Struct(OrganisationFields), path("Organisation")),
    list(
      client,
      "InvoiceReminders",
      Schema.Struct({ Enabled: Schema.optional(Schema.NullOr(Schema.Boolean)) }),
      path("InvoiceReminders/Settings"),
    ),
  ]).pipe(
    Effect.map(([organisations, [reminders]]) =>
      organisations.map((organisation) => ({
        ...organisation,
        InvoiceRemindersEnabled: reminders?.Enabled,
      })),
    ),
  );
  return Resource.entity({
    name: "organisation",
    rowSchema: OrganisationSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

export const makeAccounts = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "accounts",
    rowSchema: AccountSchema,
    version: "readAt",
    ...(yield* snapshot(
      list(client, "Accounts", Schema.Struct(AccountFields), path("Accounts")),
      hourly,
    )),
  });
});

export const makeTaxRates = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "tax_rates",
    rowSchema: TaxRateSchema,
    version: "readAt",
    ...(yield* snapshot(
      list(client, "TaxRates", Schema.Struct(TaxRateFields), path("TaxRates")).pipe(
        Effect.map((rates) => rates.map(markDeleted)),
      ),
    )),
  });
});

export const makeTrackingCategories = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "tracking_categories",
    rowSchema: TrackingCategorySchema,
    version: "readAt",
    ...(yield* snapshot(
      list(
        client,
        "TrackingCategories",
        Schema.Struct(TrackingCategoryFields),
        path("TrackingCategories"),
        { params: { includeArchived: true } },
      ),
    )),
  });
});

export const makeCurrencies = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "currencies",
    rowSchema: CurrencySchema,
    version: "readAt",
    ...(yield* snapshot(
      list(client, "Currencies", Schema.Struct(CurrencyFields), path("Currencies")),
    )),
  });
});

export const makeBrandingThemes = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "branding_themes",
    rowSchema: BrandingThemeSchema,
    version: "readAt",
    ...(yield* snapshot(
      list(client, "BrandingThemes", Schema.Struct(BrandingThemeFields), path("BrandingThemes")),
    )),
  });
});

export const makeUsers = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "users",
    rowSchema: UserSchema,
    version: "readAt",
    ...(yield* snapshot(list(client, "Users", Schema.Struct(UserFields), path("Users")))),
  });
});

export const makeItems = Effect.fnUntraced(function* (client: XeroClientService) {
  return Resource.entity({
    name: "items",
    rowSchema: ItemSchema,
    version: "readAt",
    ...(yield* snapshot(
      list(client, "Items", Schema.Struct(ItemFields), path("Items"), { params: { unitdp: 4 } }),
      hourly,
    )),
  });
});

const ContactGroupApiSchema = Schema.Struct({
  ...ContactGroupFields,
  Contacts: Schema.optional(
    Schema.NullOr(Schema.Array(Schema.Struct({ ContactID: Schema.String }))),
  ),
});

// The list leaves out members, so each group is read again.
export const makeContactGroups = Effect.fnUntraced(function* (client: XeroClientService) {
  const read = list(client, "ContactGroups", ContactGroupApiSchema, path("ContactGroups")).pipe(
    Effect.flatMap((groups) =>
      Effect.forEach(groups, (group) =>
        list(
          client,
          "ContactGroups",
          ContactGroupApiSchema,
          path(`ContactGroups/${group.ContactGroupID}`),
        ),
      ),
    ),
    Effect.map((groups) =>
      groups.flat().map(({ Contacts, ...group }) =>
        markDeleted({
          ...group,
          ContactIDs: (Contacts ?? []).map((contact) => contact.ContactID),
        }),
      ),
    ),
  );
  return Resource.entity({
    name: "contact_groups",
    rowSchema: ContactGroupSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});

// The list leaves out budget lines, so each budget is read again.
export const makeBudgets = Effect.fnUntraced(function* (client: XeroClientService) {
  const item = Schema.Struct(BudgetFields);
  const read = list(client, "Budgets", item, path("Budgets")).pipe(
    Effect.flatMap((budgets) =>
      Effect.forEach(budgets, (budget) =>
        list(client, "Budgets", item, path(`Budgets/${budget.BudgetID}`)),
      ),
    ),
    Effect.map((budgets) => budgets.flat()),
  );
  return Resource.entity({
    name: "budgets",
    rowSchema: BudgetSchema,
    version: "readAt",
    ...(yield* snapshot(read)),
  });
});
