import type { Demo } from "@useairfoil/connector-kit";

const dayMs = 24 * 60 * 60 * 1000;

export const clock = ({ now }: Demo.DemoContext) => {
  const today = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
  return {
    /** Midnight UTC, some days before today. Xero dates have no time. */
    daysAgo: (days: number) => new Date(today.getTime() - days * dayMs),
    hoursFrom: (date: Date, hours: number) => new Date(date.getTime() + hours * 60 * 60 * 1000),
    monthStart: (monthsBack: number) =>
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - monthsBack, 1)),
    monthEnd: (monthsBack: number) =>
      new Date(Date.UTC(today.getUTCFullYear(), today.getUTCMonth() - monthsBack + 1, 0)),
  };
};

/** A stable UUID for the `n`th record of one kind. */
export const id = (kind: number, n: number) =>
  `${kind.toString(16).padStart(8, "0")}-0000-4000-8000-${n.toString(16).padStart(12, "0")}`;

export const kinds = {
  organisation: 0x0a,
  account: 0x0b,
  contact: 0x0c,
  item: 0x0d,
  tracking: 0x0e,
  user: 0x0f,
  invoice: 0x10,
  payment: 0x11,
  line: 0x13,
  attachment: 0x14,
  other: 0x15,
  payroll: 0x16,
} as const;

export const organisationId = id(kinds.organisation, 1);

// [code, name, type, class]
export const accounts = [
  ["090", "Business Bank Account", "BANK", "ASSET"],
  ["091", "Business Savings Account", "BANK", "ASSET"],
  ["200", "Sales", "REVENUE", "REVENUE"],
  ["260", "Other Revenue", "REVENUE", "REVENUE"],
  ["310", "Cost of Goods Sold", "DIRECTCOSTS", "EXPENSE"],
  ["400", "Advertising", "EXPENSE", "EXPENSE"],
  ["416", "Depreciation", "EXPENSE", "EXPENSE"],
  ["429", "General Expenses", "EXPENSE", "EXPENSE"],
  ["461", "Printing & Stationery", "EXPENSE", "EXPENSE"],
  ["469", "Rent", "OVERHEADS", "EXPENSE"],
  ["477", "Wages and Salaries", "EXPENSE", "EXPENSE"],
  ["489", "Telephone & Internet", "OVERHEADS", "EXPENSE"],
  ["610", "Accounts Receivable", "CURRENT", "ASSET"],
  ["710", "Office Equipment", "FIXED", "ASSET"],
  ["711", "Less Accumulated Depreciation on Office Equipment", "FIXED", "ASSET"],
  ["800", "Accounts Payable", "CURRLIAB", "LIABILITY"],
  ["814", "Wages Payable - Payroll", "CURRLIAB", "LIABILITY"],
  ["820", "VAT", "CURRLIAB", "LIABILITY"],
  ["825", "PAYE Payable", "CURRLIAB", "LIABILITY"],
] as const;

export type AccountCode = (typeof accounts)[number][0];

export const accountId = (code: AccountCode) =>
  id(
    kinds.account,
    accounts.findIndex(([each]) => each === code),
  );

export const accountName = (code: AccountCode) =>
  accounts.find(([each]) => each === code)?.[1] ?? code;

// [name, first name, last name, is supplier]
export const contacts = [
  ["Bayside Club", "Rachel", "Moore", false],
  ["City Limousines", "Owen", "Hughes", false],
  ["Hamilton Smith Ltd", "Clara", "Smith", false],
  ["Marine Systems", "Peter", "Lang", false],
  ["Ridgeway University", "Nadia", "Farouk", false],
  ["Petrie McLoud Watson & Associates", "Simon", "Petrie", false],
  ["Boom FM", "Lucy", "Grant", false],
  ["Basket Case", "Anna", "Holt", false],
  ["Dimples Warehouse", "Tom", "Reid", false],
  ["Young Bros Transport", "Ian", "Young", false],
  ["Orlena Greenhouse Tours", "Megan", "Orr", false],
  ["Coco Café", "Luca", "Bianchi", false],
  ["PowerDirect", "Ravi", "Shah", true],
  ["Capital Cab Co", "Kevin", "Doyle", true],
  ["Swanston Security", "Helen", "Swan", true],
  ["Truxton Property Management", "Mark", "Truxton", true],
  ["SMART Agency", "Julia", "Klein", true],
  ["Net Connect", "Ben", "Carter", true],
] as const;

export const customers = contacts.flatMap((contact, index) => (contact[3] ? [] : [index]));
export const suppliers = contacts.flatMap((contact, index) => (contact[3] ? [index] : []));

export const contactRef = (index: number) => ({
  ContactID: id(kinds.contact, index),
  Name: contacts[index][0],
});

export const emailOf = (index: number) =>
  `${contacts[index][1].toLowerCase()}@${contacts[index][0].toLowerCase().replace(/[^a-z]+/g, "")}.example`;

// [code, name, sale price, purchase price]
export const items = [
  ["DESIGN-HR", "Design work, per hour", 95, 0],
  ["CONSULT-DAY", "Consulting day", 750, 0],
  ["BRAND-KIT", "Brand kit", 2400, 0],
  ["PRINT-A3", "A3 poster print run", 180, 85],
  ["WEB-CARE", "Website care plan, monthly", 220, 0],
  ["PHOTO-SET", "Product photo set", 640, 0],
] as const;

export const salesTax = "OUTPUT2";
export const purchasesTax = "INPUT2";
export const vatRate = 0.2;

export const regions = [
  ["North", id(kinds.tracking, 11)],
  ["South", id(kinds.tracking, 12)],
] as const;
export const regionCategoryId = id(kinds.tracking, 1);

export const users = [
  ["Emma", "Lawson", "ADMIN"],
  ["Noah", "Patel", "STANDARD"],
  ["Ava", "Morgan", "ADVISOR"],
] as const;

export const round = (amount: number) => Math.round(amount * 100) / 100;

export const other = (n: number) => id(kinds.other, n);

export const day = (date: Date) => date.toISOString().slice(0, 10);

export const months = 12;

// Monthly profit and loss, roughly what the invoice groups add up to.
export const profitAndLoss = [
  ["Income", "200", 18_400],
  ["Income", "260", 600],
  ["Cost of Sales", "310", -2_100],
  ["Operating Expenses", "469", -2_750],
  ["Operating Expenses", "477", -8_900],
  ["Operating Expenses", "489", -62],
  ["Operating Expenses", "400", -450],
] as const;
